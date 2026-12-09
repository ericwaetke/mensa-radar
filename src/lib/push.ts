import { createSignal } from 'solid-js'
import {
	getPushConfig,
	registerPushDevice,
	unregisterPushDevice,
} from '~/api/push'

export type FavoriteRecipe = {
	sourceID: string
	notificationsEnabled: boolean
}

const MENSA_KEY = 'favouriteMensas'
const RECIPE_KEY = 'favouriteRecipes'
const INSTALL_ID_KEY = 'mensaInstallationID'

export const [favoriteMensaIDs, setFavoriteMensaIDs] = createSignal<number[]>([])
export const [favoriteRecipes, setFavoriteRecipes] = createSignal<
	FavoriteRecipe[]
>([])
export const [notificationDenied, setNotificationDenied] = createSignal(false)
export const [pushError, setPushError] = createSignal<string | null>(null)

let loaded = false
let installID = ''

function persistMensas() {
	localStorage.setItem(MENSA_KEY, favoriteMensaIDs().join(','))
}

function persistRecipes() {
	localStorage.setItem(RECIPE_KEY, JSON.stringify(favoriteRecipes()))
}

function setError(error: unknown) {
	setPushError(error instanceof Error ? error.message : String(error))
}

/** Load persisted favorites once; safe to call from every route. */
export function loadPushState() {
	if (loaded || typeof window === 'undefined') return
	loaded = true

	const storedMensas = localStorage.getItem(MENSA_KEY)
	if (storedMensas) {
		const ids = storedMensas
			.split(',')
			.map((id) => Number.parseInt(id, 10))
			.filter((id) => Number.isFinite(id))
		setFavoriteMensaIDs([...new Set(ids)])
	}

	try {
		const storedRecipes = localStorage.getItem(RECIPE_KEY)
		if (storedRecipes) {
			const recipes = JSON.parse(storedRecipes) as FavoriteRecipe[]
			if (Array.isArray(recipes)) {
				setFavoriteRecipes(
					recipes.filter(
						(recipe) =>
							recipe &&
							typeof recipe.sourceID === 'string' &&
							recipe.sourceID.length > 0,
					),
				)
			}
		}
	} catch {
		// Ignore corrupted local state; the user can re-favorite recipes.
	}

	installID = localStorage.getItem(INSTALL_ID_KEY) ?? ''
	if (!installID) {
		installID = crypto.randomUUID()
		localStorage.setItem(INSTALL_ID_KEY, installID)
	}

	if ('Notification' in window && Notification.permission === 'granted') {
		void syncPush().catch(setError)
	}
}

export function isRecipeFavorite(sourceID: string) {
	return favoriteRecipes().some((recipe) => recipe.sourceID === sourceID)
}

export function isNotificationEnabled(sourceID: string) {
	return favoriteRecipes().some(
		(recipe) => recipe.sourceID === sourceID && recipe.notificationsEnabled,
	)
}

export function toggleFavoriteMensa(mensaID: number) {
	setFavoriteMensaIDs((previous) =>
		previous.includes(mensaID)
			? previous.filter((id) => id !== mensaID)
			: [...previous, mensaID],
	)
	persistMensas()
	void syncPush().catch(setError)
}

export function toggleFavoriteRecipe(sourceID: string) {
	setFavoriteRecipes((previous) =>
		previous.some((recipe) => recipe.sourceID === sourceID)
			? previous.filter((recipe) => recipe.sourceID !== sourceID)
			: [...previous, { sourceID, notificationsEnabled: false }],
	)
	persistRecipes()
	void syncPush().catch(setError)
}

/** Bell toggle: asks permission on the first enable, then syncs with the hub. */
export async function toggleNotifications(sourceID: string) {
	if (isNotificationEnabled(sourceID)) {
		setFavoriteRecipes((previous) =>
			previous.map((recipe) =>
				recipe.sourceID === sourceID
					? { ...recipe, notificationsEnabled: false }
					: recipe,
			),
		)
		persistRecipes()
		await syncPush()
		return
	}

	if (
		!('Notification' in window) ||
		!('serviceWorker' in navigator) ||
		!('PushManager' in window)
	) {
		setPushError('Dieser Browser unterstützt keine Benachrichtigungen.')
		return
	}

	let permission = Notification.permission
	if (permission === 'default') permission = await Notification.requestPermission()
	if (permission !== 'granted') {
		setNotificationDenied(true)
		return
	}

	setNotificationDenied(false)
	setPushError(null)
	try {
		await ensureSubscription()
		setFavoriteRecipes((previous) => {
			const without = previous.filter((recipe) => recipe.sourceID !== sourceID)
			return [...without, { sourceID, notificationsEnabled: true }]
		})
		persistRecipes()
		await syncPush()
	} catch (error) {
		setError(error)
	}
}

function urlBase64ToUint8Array(base64url: string): Uint8Array {
	const padding = '='.repeat((4 - (base64url.length % 4)) % 4)
	const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/')
	return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
}

async function ensureSubscription() {
	const registration = await navigator.serviceWorker.ready
	let subscription = await registration.pushManager.getSubscription()
	if (!subscription) {
		const { vapidPublicKey } = await getPushConfig()
		if (!vapidPublicKey) {
			throw new Error('Web Push ist auf dem Server nicht konfiguriert.')
		}
		subscription = await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
		})
	}
	return subscription
}

/**
 * Upload the current rule set. Both lists are needed: the hub matches
 * favorite recipes against today's servings at favorite canteens.
 */
export async function syncPush() {
	if (!installID) return
	const favoriteMensaIDsSorted = [...favoriteMensaIDs()].sort((a, b) => a - b)
	const recipeSourceIDs = favoriteRecipes()
		.filter((recipe) => recipe.notificationsEnabled)
		.map((recipe) => recipe.sourceID)
		.sort()

	if (favoriteMensaIDsSorted.length === 0 && recipeSourceIDs.length === 0) {
		await unregisterPushDevice(installID)
		return
	}

	// Never trigger a permission prompt from a plain favorite toggle.
	if (!('Notification' in window) || Notification.permission !== 'granted') return

	const subscription = await ensureSubscription()
	const subscriptionJSON = subscription.toJSON()
	const keys = subscriptionJSON.keys
	if (!subscriptionJSON.endpoint || !keys?.p256dh || !keys.auth) {
		throw new Error('Die Push-Subscription ist ungültig.')
	}

	await registerPushDevice({
		installID,
		platform: 'web',
		webPush: {
			endpoint: subscriptionJSON.endpoint,
			p256dh: keys.p256dh,
			auth: keys.auth,
		},
		favoriteMensaIDs: favoriteMensaIDsSorted,
		recipeSourceIDs,
	})
}

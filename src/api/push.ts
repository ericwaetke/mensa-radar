'use server'

import { withServerActionInstrumentation } from '@sentry/solidstart'

function hubOrigin() {
	const hubUrlString = process.env.HUB_URL
	if (!hubUrlString) throw new Error('HUB_URL is not defined')
	return new URL(hubUrlString).origin
}

/** The VAPID public key is public; the private key stays on the hub. */
export async function getPushConfig() {
	return withServerActionInstrumentation('getPushConfig', async () => {
		const response = await fetch(`${hubOrigin()}/api/push/config`)
		if (!response.ok) throw new Error('Push configuration is unavailable')
		const data = (await response.json()) as {
			vapidPublicKey: string | null
		}
		return data
	})
}

type RegisterBody = {
	installID: string
	platform: 'web'
	webPush: { endpoint: string; p256dh: string; auth: string }
	favoriteMensaIDs: number[]
	recipeSourceIDs: string[]
}

export async function registerPushDevice(body: RegisterBody) {
	return postToHub('/api/push/register', body, 'registerPushDevice')
}

export async function unregisterPushDevice(installID: string) {
	return postToHub('/api/push/unregister', { installID }, 'unregisterPushDevice')
}

async function postToHub(path: string, body: unknown, name: string) {
	return withServerActionInstrumentation(name, async () => {
		const response = await fetch(`${hubOrigin()}${path}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		})
		if (!response.ok) throw new Error(`Push registration failed (${response.status})`)
		const data = (await response.json()) as { ok?: boolean }
		if (!data.ok) throw new Error('Push registration was rejected')
		return data
	})
}

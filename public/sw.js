self.addEventListener('install', (event) => {
	event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
	event.waitUntil(self.clients.claim())
})

/** Only allow same-origin deep links from the notification payload. */
function deepLink(value) {
	if (typeof value !== 'string') return '/'
	try {
		const url = new URL(value, self.location.origin)
		if (url.origin !== self.location.origin) return '/'
		return url.pathname + url.search + url.hash
	} catch {
		return '/'
	}
}

self.addEventListener('push', (event) => {
	let payload = {}
	try {
		payload = event.data ? event.data.json() : {}
	} catch {
		// Fall back to a generic notification for malformed payloads.
	}

	const url = deepLink(payload.webUrl || payload.url)
	event.waitUntil(
		self.registration.showNotification(payload.title || 'Mensa Radar', {
			body: payload.body || '',
			icon: '/favicon.svg',
			badge: '/favicon.svg',
			tag: 'mensa-radar-digest',
			data: { url },
		}),
	)
})

self.addEventListener('notificationclick', (event) => {
	event.notification.close()
	const target = new URL(
		deepLink(event.notification.data && event.notification.data.url),
		self.location.origin,
	).href

	event.waitUntil(
		self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
			for (const client of clients) {
				if (client.url === target && 'focus' in client) return client.focus()
			}
			if (self.clients.openWindow) return self.clients.openWindow(target)
		}),
	)
})

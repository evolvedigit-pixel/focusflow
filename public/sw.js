// Service worker de StudySeal : uniquement pour les notifications de rappel.
// (Pas de cache hors ligne : le site reste toujours à jour.)

self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

self.addEventListener("push", (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data && event.data.text() } }
  const title = data.title || "StudySeal"
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || "C'est l'heure de réviser.",
    icon: "/icons/192",
    tag: data.tag || "kanzen-rappel",
    renotify: true,
    data: { url: data.url || "/focus" },
  }))
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const url = new URL((event.notification.data && event.notification.data.url) || "/focus", self.location.origin).href
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
    for (const c of all) {
      if (c.url.startsWith(self.location.origin) && "focus" in c) {
        await c.focus()
        if ("navigate" in c) return c.navigate(url)
        return
      }
    }
    return self.clients.openWindow(url)
  })())
})

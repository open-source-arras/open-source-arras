self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", async () => {
    await self.registration.unregister();
    for (const e of await self.clients.matchAll({
        type: "window"
    })) {
        e.navigate(e.url);
    }
});

const CACHE_NAME = "binko-shell-v2";
const APP_SHELL_ASSETS = [
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
  "/icons/maskable-512.svg",
  "/manifest.webmanifest",
];

const NETWORK_ONLY_PREFIXES = [
  "/api/",
  "/auth",
  "/login",
  "/dashboard",
  "/admin",
  "/__/auth",
];

const NETWORK_ONLY_HOSTS = [
  "firebaseapp.com",
  "firebaseio.com",
  "firebaseinstallations.googleapis.com",
  "firestore.googleapis.com",
  "identitytoolkit.googleapis.com",
  "securetoken.googleapis.com",
  "www.googleapis.com",
];

function isNetworkOnly(url) {
  if (NETWORK_ONLY_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    return true;
  }

  if (NETWORK_ONLY_HOSTS.some((host) => url.hostname.endsWith(host))) {
    return true;
  }

  return false;
}

function isStaticShellAsset(url) {
  if (url.origin !== self.location.origin) {
    return false;
  }

  // Never cache local development chunks so HMR/dev builds are never stale
  if (
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.pathname.includes("webpack") ||
    url.pathname.includes("turbopack")
  ) {
    return false;
  }

  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (!url.protocol.startsWith("http")) {
    return;
  }

  // Strictly Network-Only for API, Firebase, and auth/account routes
  if (isNetworkOnly(url)) {
    event.respondWith(fetch(request));
    return;
  }

  // Cache-first only for immutable static app shell assets
  if (isStaticShellAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) {
          return cached;
        }
        return fetch(request).then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
  }
});

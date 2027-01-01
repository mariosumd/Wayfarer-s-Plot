'use strict';

const CACHE_PREFIX = 'wayfarer-plot-shell-';
const META_CACHE = 'wayfarer-plot-meta-v1';
const SCOPE_URL = new URL(self.registration.scope);
const ACTIVE_VERSION_URL = new URL('__wayfarer_active_version__', SCOPE_URL);
const VERSION_URL = new URL('update/version.json', SCOPE_URL);
const GAME_URL = new URL('wayfarer_s_plot.html', SCOPE_URL);
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

function cacheName(version) {
  return `${CACHE_PREFIX}${version}`;
}

function compareVersions(left, right) {
  const leftParts = left.split('.').map(Number);
  const rightParts = right.split('.').map(Number);
  for (let index = 0; index < leftParts.length; index += 1) {
    if (leftParts[index] !== rightParts[index]) return leftParts[index] - rightParts[index];
  }
  return 0;
}

function resolveAsset(path) {
  if (typeof path !== 'string' || !path.startsWith('./')) {
    throw new Error(`Invalid update asset path: ${path}`);
  }
  const url = new URL(path, SCOPE_URL);
  if (url.origin !== SCOPE_URL.origin || !url.pathname.startsWith(SCOPE_URL.pathname)) {
    throw new Error(`Update asset is outside the app scope: ${path}`);
  }
  return url;
}

function validateManifest(manifest) {
  if (!manifest || typeof manifest !== 'object' ||
      typeof manifest.version !== 'string' || !VERSION_PATTERN.test(manifest.version) ||
      !Array.isArray(manifest.assets) || manifest.assets.length === 0 ||
      !manifest.assets.includes('./wayfarer_s_plot.html')) {
    throw new Error('The update source returned an invalid release manifest.');
  }
  manifest.assets.forEach(resolveAsset);
  return manifest;
}

async function readActiveVersion() {
  const metadata = await caches.open(META_CACHE);
  const response = await metadata.match(ACTIVE_VERSION_URL);
  if (!response) return null;
  const value = await response.json();
  return typeof value.version === 'string' ? value.version : null;
}

async function setActiveVersion(version) {
  const metadata = await caches.open(META_CACHE);
  await metadata.put(
    ACTIVE_VERSION_URL,
    new Response(JSON.stringify({ version }), { headers: { 'Content-Type': 'application/json' } })
  );
}

async function cacheRelease(manifest) {
  const name = cacheName(manifest.version);
  await caches.delete(name);
  const releaseCache = await caches.open(name);
  try {
    for (const path of manifest.assets) {
      const url = resolveAsset(path);
      const downloadUrl = new URL(url.href);
      downloadUrl.searchParams.set('wayfarer-release', manifest.version);
      const response = await fetch(downloadUrl.href, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Could not download ${path} (${response.status}).`);
      await releaseCache.put(url, response);
    }
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
  return name;
}

async function readLatestManifest() {
  const response = await fetch(VERSION_URL.href, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load version manifest (${response.status}).`);
  return validateManifest(await response.json());
}

async function installInitialRelease() {
  const activeVersion = await readActiveVersion();
  if (activeVersion && await caches.has(cacheName(activeVersion))) return;
  const manifest = await readLatestManifest();
  await cacheRelease(manifest);
  await setActiveVersion(manifest.version);
}

async function applyRelease(manifestInput) {
  const manifest = validateManifest(manifestInput);
  const activeVersion = await readActiveVersion();
  if (!activeVersion) throw new Error('No installed game version was found.');
  const comparison = compareVersions(manifest.version, activeVersion);
  if (comparison === 0) return { status: 'current', version: activeVersion };
  if (comparison < 0) throw new Error('The update source is older than the installed game.');

  const newCache = await cacheRelease(manifest);
  await setActiveVersion(manifest.version);
  const cacheNames = await caches.keys();
  for (const name of cacheNames) {
    if (name.startsWith(CACHE_PREFIX) && name !== newCache) {
      try {
        await caches.delete(name);
      } catch (error) {
        console.warn(`Could not remove old app cache ${name}:`, error);
      }
    }
  }
  return { status: 'updated', version: manifest.version };
}

self.addEventListener('install', (event) => {
  event.waitUntil(installInitialRelease());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  const replyPort = event.ports[0];
  if (!replyPort) return;

  if (event.data && event.data.type === 'GET_VERSION') {
    event.waitUntil(readActiveVersion()
      .then((version) => {
        if (!version) throw new Error('No offline game version is installed.');
        replyPort.postMessage({ ok: true, version });
      })
      .catch((error) => {
        console.error('Wayfarer version read failed:', error);
        replyPort.postMessage({ ok: false, error: error.message });
      }));
  } else if (event.data && event.data.type === 'APPLY_UPDATE') {
    event.waitUntil(applyRelease(event.data.manifest)
      .then((result) => replyPort.postMessage({ ok: true, ...result }))
      .catch((error) => {
        console.error('Wayfarer release install failed:', error);
        replyPort.postMessage({ ok: false, error: error.message });
      }));
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== SCOPE_URL.origin) return;

  if (url.pathname === VERSION_URL.pathname) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  event.respondWith((async () => {
    const version = await readActiveVersion();
    const activeCache = version ? await caches.open(cacheName(version)) : null;
    if (activeCache) {
      const cached = await activeCache.match(request, { ignoreSearch: true });
      if (cached) return cached;
    }
    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode === 'navigate' && activeCache) {
        const fallback = await activeCache.match(GAME_URL);
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});

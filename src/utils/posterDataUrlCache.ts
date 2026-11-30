// Poster data-URL cache — one `get_poster_data_url` IPC round trip per
// poster path per library load, instead of one per card mount.
//
// Every library card (HomeTab, KodiHomeLayout) resolves its local poster
// through the Rust `get_poster_data_url` command, which reads the file, checks
// it against the library, and base64-encodes it. Without a cache, every tab
// switch, filter change, or search keystroke that remounts the grid re-issued
// that IPC call — plus a fresh base64 copy — for every visible poster, even
// though the poster bytes had not changed. The cache is cleared whenever the
// library reloads (`loadMedia`), so a re-enriched poster is never stale
// longer than one library load, and it is capped so a large library cannot
// grow the JS heap without bound (data URLs hold the full base64 in memory).

import { invoke } from "@tauri-apps/api/core";

const MAX_CACHED_POSTERS = 256;

export interface PosterDataUrlCache {
  get: (path: string) => Promise<string>;
  clear: () => void;
}

/**
 * A cache + in-flight de-duplicator over any poster fetcher. The app wires
 * it to the Tauri command below; tests pass a stub fetcher instead.
 */
export function createPosterDataUrlCache(
  fetch: (path: string) => Promise<string>,
): PosterDataUrlCache {
  const cache = new Map<string, string>();
  const inflight = new Map<string, Promise<string>>();
  // Bumped by clear() so a poster fetch started before a library reload
  // can never populate the fresh cache with pre-reload bytes.
  let generation = 0;

  function remember(path: string, dataUrl: string): void {
    if (cache.has(path)) cache.delete(path);
    cache.set(path, dataUrl);
    while (cache.size > MAX_CACHED_POSTERS) {
      const oldest = cache.keys().next();
      if (oldest.done) break;
      cache.delete(oldest.value);
    }
  }

  return {
    get(path: string): Promise<string> {
      const hit = cache.get(path);
      if (hit !== undefined) return Promise.resolve(hit);
      const pending = inflight.get(path);
      if (pending !== undefined) return pending;
      const startedGeneration = generation;
      const request = fetch(path)
        .then((dataUrl) => {
          // A library reload in the meantime invalidates this result.
          if (startedGeneration === generation) remember(path, dataUrl);
          inflight.delete(path);
          return dataUrl;
        })
        .catch((error: unknown) => {
          inflight.delete(path);
          throw error;
        });
      inflight.set(path, request);
      return request;
    },
    clear(): void {
      cache.clear();
      generation += 1;
    },
  };
}

const defaultCache = createPosterDataUrlCache((path) =>
  invoke<string>("get_poster_data_url", { path }),
);

/** Resolves a local poster path to a data URL, cached + de-duplicated. */
export function getPosterDataUrl(path: string): Promise<string> {
  return defaultCache.get(path);
}

/** Drops every cached poster. Call when the library reloads. */
export function clearPosterDataUrlCache(): void {
  defaultCache.clear();
}

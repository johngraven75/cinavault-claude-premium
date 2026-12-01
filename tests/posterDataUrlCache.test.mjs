import test from "node:test";
import assert from "node:assert/strict";

import { createPosterDataUrlCache } from "../src/utils/posterDataUrlCache.ts";

// Poster data-URL cache: one `get_poster_data_url` IPC round trip per poster
// path per library load, not one per card mount. The cache is exercised
// through its fetcher seam with a counting stub — no Tauri runtime needed.

test("poster cache issues one fetch per path and reuses it", async () => {
  let calls = 0;
  const cache = createPosterDataUrlCache(async (path) => {
    calls += 1;
    return `data:image/jpeg;base64,${path.length}`;
  });

  const first = await cache.get("/posters/a.jpg");
  const second = await cache.get("/posters/a.jpg");
  assert.equal(first, second);
  assert.equal(calls, 1);

  // A different path is a separate entry.
  await cache.get("/posters/b.jpg");
  assert.equal(calls, 2);

  // Clearing the cache (library reload) forces a fresh fetch.
  cache.clear();
  await cache.get("/posters/a.jpg");
  assert.equal(calls, 3);
});

test("concurrent requests for one poster share a single fetch", async () => {
  let calls = 0;
  const cache = createPosterDataUrlCache(async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 5));
    return "data:image/jpeg;base64,x";
  });

  const results = await Promise.all([
    cache.get("/posters/shared.jpg"),
    cache.get("/posters/shared.jpg"),
    cache.get("/posters/shared.jpg"),
  ]);
  assert.deepEqual(results, [
    "data:image/jpeg;base64,x",
    "data:image/jpeg;base64,x",
    "data:image/jpeg;base64,x",
  ]);
  assert.equal(calls, 1);
});

test("a failed poster fetch is not cached", async () => {
  let calls = 0;
  const cache = createPosterDataUrlCache(async () => {
    calls += 1;
    throw new Error("Poster is not attached to a library item");
  });

  await assert.rejects(() => cache.get("/posters/missing.jpg"));
  await assert.rejects(() => cache.get("/posters/missing.jpg"));
  assert.equal(calls, 2);
});

test("a fetch started before a reload does not poison the fresh cache", async () => {
  let release;
  let calls = 0;
  const cache = createPosterDataUrlCache(
    () =>
      new Promise((resolve) => {
        calls += 1;
        release = resolve;
      }),
  );

  const pending = cache.get("/posters/stale.jpg");
  cache.clear();
  release("data:image/jpeg;base64,stale");
  assert.equal(await pending, "data:image/jpeg;base64,stale");

  // The cleared cache must fetch again rather than serve the stale bytes.
  const fresh = cache.get("/posters/stale.jpg");
  assert.equal(calls, 2);
  release("data:image/jpeg;base64,fresh");
  assert.equal(await fresh, "data:image/jpeg;base64,fresh");
});

import { afterEach, expect, it, vi } from 'vitest';
import { buildDigest, FeedUnavailableError, NoRecentStoriesError } from '../src/content';

const edition = { level: 'county' as const, state: 'texas', county: 'llano', timeZone: 'America/Chicago' };
afterEach(() => vi.unstubAllGlobals());

it('distinguishes a fully checked quiet desk from infrastructure failure', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ items: [] })));
  await expect(buildDigest(edition)).rejects.toBeInstanceOf(NoRecentStoriesError);
});

it.each([null, { items: [], meta: { stale: true } }, { items: 'invalid' }])(
  'keeps an unavailable, stale or malformed desk retryable', async (bad) => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.includes('/sports?')) return bad === null ? new Response('', { status: 503 }) : Response.json(bad);
      return Response.json({ items: [] });
    }));
    await expect(buildDigest(edition)).rejects.toBeInstanceOf(FeedUnavailableError);
  },
);

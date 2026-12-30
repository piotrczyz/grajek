import { parseDeviceId } from '../devices/validation.js';
import { bodySize, error, header, noContent, type HttpRequest, type HttpResponse } from '../http.js';
import type { NutyStore } from './store.js';

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** A read still pending after this long was cut off and will not finish. */
export const STALE_MS = 5 * 60 * 1000;

const HOUR_MS = 60 * 60 * 1000;
/** Per device, against mistakes. */
export const DEVICE_LIMIT = { limit: 10, windowMs: HOUR_MS };
/** For everybody together: device ids can be made up, so this one caps the cost. */
export const TOTAL_LIMIT = { limit: 200, windowMs: 24 * HOUR_MS };
/** Not a UUID, so it never collides with a device id. */
export const TOTAL_KEY = 'all';

export interface NutyHandlerDeps {
  store: NutyStore;
  now: () => Date;
  /** `false` until the reader is deployed; then no photo is accepted. */
  enabled: () => boolean;
  onError?: (error: unknown) => void;
}

/** `/nuty/{id}`, with or without the `/api` prefix. */
const ROUTE = /^(?:\/api)?\/nuty\/([^/]+)\/?$/;

/**
 * The phone's only way to the photos and results:
 * `PUT` a photo (202), `GET` the state until it is done, `DELETE` it all.
 * The random id made by the phone is the only key to the result.
 */
export function createNutyHandler(deps: NutyHandlerDeps) {
  const { store, now } = deps;

  async function put(req: HttpRequest, res: HttpResponse, id: string) {
    if (!deps.enabled()) {
      return error(res, 503, 'unavailable');
    }
    if (bodySize(req) > MAX_PHOTO_BYTES) {
      return error(res, 413, 'body_too_large');
    }
    const type = (header(req, 'content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!PHOTO_TYPES.includes(type)) {
      return error(res, 415, 'unsupported_media_type');
    }
    if (!req.rawBody?.length) {
      return error(res, 400, 'empty_body');
    }
    const deviceId = parseDeviceId(header(req, 'x-device-id'));
    if (!deviceId) {
      return error(res, 400, 'invalid_device_id');
    }
    // A retry of an accepted photo starts nothing and counts nothing.
    if (!(await store.get(id))) {
      const at = now();
      for (const [key, { limit, windowMs }] of [
        [deviceId, DEVICE_LIMIT],
        [TOTAL_KEY, TOTAL_LIMIT],
      ] as const) {
        const hit = await store.hitRateLimit(key, at, limit, windowMs);
        if (!hit.allowed) {
          res.set('Retry-After', String(hit.retryAfterSec));
          return error(res, 429, 'rate_limited');
        }
      }
      await store.start(id, req.rawBody, type, at);
    }
    return noContent(res, 202);
  }

  async function get(res: HttpResponse, id: string) {
    const read = await store.get(id);
    if (!read) {
      return error(res, 404, 'not_found');
    }
    if (read.status === 'done') {
      res.status(200).json({ status: 'done', musicxml: read.musicxml });
    } else if (read.status === 'failed') {
      res.status(200).json({ status: 'failed', reason: read.reason });
    } else if (now().getTime() - read.createdAt.getTime() > STALE_MS) {
      res.status(200).json({ status: 'failed', reason: 'failed' });
    } else {
      res.status(200).json({ status: 'pending' });
    }
  }

  return async function handle(req: HttpRequest, res: HttpResponse): Promise<void> {
    res.set('Cache-Control', 'no-store');
    const match = ROUTE.exec(req.path);
    if (!match) {
      return error(res, 404, 'not_found');
    }
    const id = parseDeviceId(match[1]);
    if (!id) {
      return error(res, 400, 'invalid_id');
    }
    try {
      switch (req.method) {
        case 'PUT':
          return await put(req, res, id);
        case 'GET':
          return await get(res, id);
        case 'DELETE':
          await store.remove(id);
          return noContent(res);
        default:
          res.set('Allow', 'GET, PUT, DELETE');
          return error(res, 405, 'method_not_allowed');
      }
    } catch (err) {
      deps.onError?.(err);
      return error(res, 500, 'internal');
    }
  };
}

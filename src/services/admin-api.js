// Generic helpers matching FastAPI admin list/write contract
// (app/presentation/schemas/admin_common.py): Paginated{items,total,page,page_size},
// ReorderRequest{ids}, MessageOut{message}. Server owns sort/search columns;
// client only sends page/page_size/q (+ module-specific extra filters).
// Bulk delete is per-id DELETE (no BE bulk-delete route).
import { API_BASE, apiFetch, ApiError } from "@/services/api-base";

/**
 * @template T
 * @typedef {Object} Paginated
 * @property {T[]} items
 * @property {number} total
 * @property {number} page
 * @property {number} page_size
 */

/**
 * @typedef {Object} MessageOut
 * @property {string} message
 */

const JSON_HEADERS = {
  "Content-Type": "application/json",
};
export function fetchPaginated(path, params) {
  const search = new URLSearchParams({
    page: String(params.page),
    page_size: String(params.page_size)
  });
  if (params.q) search.set("q", params.q);
  for (const [key, value] of Object.entries(params.extra ?? {})) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return apiFetch(`${path}?${search.toString()}`, {
    credentials: "include"
  });
}

/**
 * FastAPI error bodies: `{detail: string}` or delete-guard
 * `{detail: {message, booking_count}}` (see `app/application/catalog/delete_guards.py`).
 */
export function getErrorMessage(err, fallback) {
  if (err instanceof ApiError) {
    const body = err.body;
    if (typeof body?.detail === "string") return body.detail;
    if (body?.detail && typeof body.detail === "object" && body.detail.message) {
      return body.detail.message;
    }
    // FastAPI request-validation 422: detail is a list of {loc, msg}.
    if (Array.isArray(body?.detail) && body.detail[0]?.msg) {
      return String(body.detail[0].msg);
    }
  }
  return fallback;
}
export function adminGet(path) {
  return apiFetch(path, {
    credentials: "include"
  });
}
export function adminCreate(path, body) {
  return apiFetch(path, {
    method: "POST",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify(body)
  });
}
/**
 * POST whose answer arrives as server-sent events; `onEvent` gets each one while
 * the server is still working. Resolves when the stream ends.
 */
export async function adminStream(path, body, onEvent) {
  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    method: "POST",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    throw new ApiError(res.status, await res.json().catch(() => null));
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += value;
    const events = buffer.split("\n\n");
    buffer = events.pop();
    for (const event of events) {
      if (event.startsWith("data: ")) onEvent(JSON.parse(event.slice(6)));
    }
  }
}
export function adminUpdate(path, body) {
  return apiFetch(path, {
    method: "PUT",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify(body)
  });
}
export function adminDelete(path) {
  return apiFetch(path, {
    method: "DELETE",
    credentials: "include"
  });
}
export function adminReorder(path, ids) {
  return apiFetch(path, {
    method: "POST",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify({
      ids
    })
  });
}
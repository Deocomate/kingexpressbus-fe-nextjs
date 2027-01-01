// Admin-only auth calls. Same httpOnly cookie as the client portal (see
// src/services/client-auth.js), but /admin/auth/login puts a revocable device
// session in it and requires a location; the customer login refuses admins.
// /auth/me and /auth/logout work for both.
import { adminCreate } from "@/services/admin-api";
import { apiFetch } from "@/services/api-base";
import { getMe, logout } from "@/services/client-auth";
export { getMe, logout };
export function adminLogin(input) {
  return apiFetch("/admin/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    credentials: "include",
    body: JSON.stringify(input)
  });
}

export const ADMIN_DEVICES_PATH = "/admin/auth/devices";

/** Keeps the location of this sign-in current in the device list. */
export function sendLocation(location) {
  return adminCreate(`${ADMIN_DEVICES_PATH}/location`, location);
}

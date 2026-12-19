// Customer contact rules shared by the bus / hotel / tour booking forms.
// Mirrors the backend (app/core/contact_validation.py):
//   - at least one of email / WhatsApp phone,
//   - online bank transfer (QR) requires an email,
//   - every value given must be valid.
// The backend additionally checks via DNS that the email domain really
// receives mail; its 422 `{detail: {error, field}}` is mapped by
// contactErrorFromApi so the message is shown in the user's language.

const CONTACT_CODES = new Set([
  "contact_required",
  "email_required_for_online",
  "email_invalid",
  "email_undeliverable",
  "phone_invalid",
]);

export function isValidEmailSyntax(value) {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value);
}

// E.164: "+" then 8–15 digits, country code not starting with 0.
export function isValidWhatsappPhone(value) {
  return /^\+[1-9]\d{7,14}$/.test(value.replace(/[\s.()-]/g, ""));
}

/** Returns `{ field: "email" | "phone", code }` or null when valid. */
export function validateContact({ email, phone, requireEmail }) {
  const e = (email || "").trim();
  const p = (phone || "").trim();
  if (requireEmail && !e) return { field: "email", code: "email_required_for_online" };
  if (!e && !p) return { field: "email", code: "contact_required" };
  if (p && !isValidWhatsappPhone(p)) return { field: "phone", code: "phone_invalid" };
  if (e && !isValidEmailSyntax(e)) return { field: "email", code: "email_invalid" };
  return null;
}

/** Maps a backend contact 422 to `{ field, code }`, else null. */
export function contactErrorFromApi(err) {
  const detail = err?.body?.detail;
  if (!detail || typeof detail !== "object" || !CONTACT_CODES.has(detail.error)) {
    return null;
  }
  return {
    field: detail.field === "customer_phone" ? "phone" : "email",
    code: detail.error,
  };
}

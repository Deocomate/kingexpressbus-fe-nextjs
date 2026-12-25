/**
 * Hotline and WhatsApp can be two different numbers. Every place that shows
 * them goes through here so each number always carries its own label.
 */

/** Digits in international form: "0924 300 366" and "+84 924300366" → "84924300366". */
export function phoneDigits(raw) {
  return String(raw ?? "")
    .replace(/\D/g, "")
    .replace(/^00/, "")
    .replace(/^0/, "84")
    .replace(/^840/, "84");
}

export function telHref(raw) {
  return `tel:${String(raw ?? "").replace(/[^\d+]/g, "")}`;
}

export function whatsappHref(raw) {
  return `https://wa.me/${phoneDigits(raw)}`;
}

export function isSamePhone(a, b) {
  const digits = phoneDigits(a);
  return digits !== "" && digits === phoneDigits(b);
}

/** Profile fields the functions below read, to pass to client components. */
export function pickContactFields(profile) {
  const { hotline, whatsapp, whatsapp_status, whatsapp_2, whatsapp_2_status } = profile;
  return { hotline, whatsapp, whatsapp_status, whatsapp_2, whatsapp_2_status };
}

const STATUS_LABELS = { online: "Online", offline: "Offline" };

function whatsappContact(key, label, number, status) {
  return {
    key,
    label,
    number,
    href: whatsappHref(number),
    external: true,
    status: STATUS_LABELS[status] ? status : null,
    statusLabel: STATUS_LABELS[status] ?? null,
  };
}

/**
 * WhatsApp numbers shown to customers, with the status staff set in the admin.
 * The API sends null for a hidden number; an offline one is still listed so
 * customers who already chat with it find it.
 */
export function getWhatsappNumbers(profile) {
  const first = phoneDigits(profile?.whatsapp) ? profile.whatsapp : null;
  const second = phoneDigits(profile?.whatsapp_2) ? profile.whatsapp_2 : null;
  if (!first) {
    return second
      ? [whatsappContact("whatsapp", "WhatsApp", second, profile.whatsapp_2_status)]
      : [];
  }
  const contacts = [whatsappContact("whatsapp", "WhatsApp", first, profile.whatsapp_status)];
  if (second && !isSamePhone(first, second)) {
    contacts.push(
      whatsappContact(
        "whatsapp2",
        "WhatsApp 2 (when busy)",
        second,
        profile.whatsapp_2_status,
      ),
    );
  }
  return contacts;
}

/**
 * Hotline, then the WhatsApp numbers. A number used for both gets two entries:
 * one calls, the other opens a chat and carries the online/offline status.
 *
 * @returns {{key: "hotline"|"whatsapp"|"whatsapp2", label: string, number: string,
 *   href: string, external: boolean, status?: "online"|"offline"|null,
 *   statusLabel?: string|null}[]}
 */
export function getContactNumbers(profile) {
  const contacts = getWhatsappNumbers(profile);
  if (phoneDigits(profile?.hotline)) {
    contacts.unshift({
      key: "hotline",
      label: "Hotline",
      number: profile.hotline,
      href: telHref(profile.hotline),
      external: false,
    });
  }
  return contacts;
}

/** "WhatsApp: +84… (Online)", for links that show only an icon. */
export function contactTitle(contact) {
  const status = contact.statusLabel ? ` (${contact.statusLabel})` : "";
  return `${contact.label}: ${contact.number}${status}`;
}

/** "+84924300366" as people read it: 0924 300 366 at home, +84 924 300 366 abroad. */
export function readablePhone(raw, locale) {
  const match = /^(?:\+?84|0)(\d{3})(\d{3})(\d{3})$/.exec(String(raw).replace(/[^\d+]/g, ""));
  if (!match) return raw;
  return `${locale === "vi" ? "0" : "+84 "}${match.slice(1).join(" ")}`;
}

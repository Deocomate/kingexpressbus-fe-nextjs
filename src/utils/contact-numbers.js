/**
 * Hotline and WhatsApp can be two different numbers. Every place that shows
 * them goes through here so each number always carries its own label, and the
 * two are merged into one entry only when they really are the same number.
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

const WHATSAPP_2_LABEL = "WhatsApp 2 (when busy)";

/**
 * Second WhatsApp number, sent by the API only while staff have it switched on.
 * Often the hotline number too: it still gets its own entry, because that one
 * calls and this one opens a chat.
 */
export function secondWhatsapp(profile) {
  const number = profile?.whatsapp_2;
  if (!phoneDigits(number) || isSamePhone(number, profile.whatsapp)) return null;
  return {
    key: "whatsapp2",
    label: WHATSAPP_2_LABEL,
    number,
    href: whatsappHref(number),
    external: true,
  };
}

/**
 * @param {{hotline?: string|null, whatsapp?: string|null, whatsapp_2?: string|null}|null|undefined} profile
 * @returns {{key: "hotline"|"whatsapp"|"both"|"whatsapp2", label: string, number: string,
 *   href: string, external: boolean}[]}
 */
export function getContactNumbers(profile) {
  const hotline = phoneDigits(profile?.hotline) ? profile.hotline : null;
  const whatsapp = phoneDigits(profile?.whatsapp) ? profile.whatsapp : null;
  const second = secondWhatsapp(profile);
  if (hotline && isSamePhone(hotline, whatsapp)) {
    return [
      {
        key: "both",
        label: "Hotline / WhatsApp",
        number: hotline,
        href: telHref(hotline),
        external: false,
      },
      second,
    ].filter(Boolean);
  }
  return [
    hotline && {
      key: "hotline",
      label: "Hotline",
      number: hotline,
      href: telHref(hotline),
      external: false,
    },
    whatsapp && {
      key: "whatsapp",
      label: "WhatsApp",
      number: whatsapp,
      href: whatsappHref(whatsapp),
      external: true,
    },
    second,
  ].filter(Boolean);
}

/** "+84924300366" as people read it: 0924 300 366 at home, +84 924 300 366 abroad. */
export function readablePhone(raw, locale) {
  const match = /^(?:\+?84|0)(\d{3})(\d{3})(\d{3})$/.exec(String(raw).replace(/[^\d+]/g, ""));
  if (!match) return raw;
  return `${locale === "vi" ? "0" : "+84 "}${match.slice(1).join(" ")}`;
}

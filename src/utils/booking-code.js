const SHORT_CODE_LENGTH = 12;
const PREVIEW_LENGTH = 4;

/** Codes like WEB12345678 are shown whole; old 16-character ones are cut. */
export function shortBookingCode(code) {
  const text = String(code ?? "");
  return text.length <= SHORT_CODE_LENGTH
    ? text
    : `${text.slice(0, PREVIEW_LENGTH)}…`;
}

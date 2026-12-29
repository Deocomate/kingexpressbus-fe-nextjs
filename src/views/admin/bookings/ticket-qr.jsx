import qrcode from "qrcode-generator";
import { getSiteUrl } from "@/lib/seo/site-url";
import { CLIENT_ROUTES } from "@/services/client-routes";

/** Public page that shows whether a ticket is real; opens in the phone's language. */
export function ticketCheckUrl(code) {
  return `${getSiteUrl()}${CLIENT_ROUTES.ticketCheck}/${encodeURIComponent(code)}`;
}

/** QR code as one crisp SVG path, with the white margin scanners need. */
export function TicketQr({ code, size }) {
  const qr = qrcode(0, "M");
  qr.addData(ticketCheckUrl(code));
  qr.make();
  const count = qr.getModuleCount();
  const quiet = 3;
  let path = "";
  for (let y = 0; y < count; y += 1) {
    for (let x = 0; x < count; x += 1) {
      if (qr.isDark(y, x)) path += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }
  const box = count + quiet * 2;
  return (
    <svg
      role="img"
      aria-label={`QR ${code}`}
      width={size}
      height={size}
      viewBox={`0 0 ${box} ${box}`}
      shapeRendering="crispEdges"
      style={{ display: "block" }}
    >
      <rect width={box} height={box} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  );
}

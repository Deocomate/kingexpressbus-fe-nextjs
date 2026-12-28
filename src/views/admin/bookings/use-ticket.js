import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toCanvas } from "html-to-image";
import { toast } from "sonner";
import { apiFetch } from "@/services/api-base";
import { useMediaQuery } from "@/hooks/use-media-query";
import { phoneDigits, whatsappHref } from "@/utils/contact-numbers";
import { ticketMessage } from "@/views/admin/bookings/ticket-message";
import { contactLinesFrom } from "@/views/admin/bookings/ticket-sheet";

const REDRAW_MS = 250;

export async function copyText(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error("Không thể sao chép.");
  }
}

function pngFile(image, name) {
  return new File([image.blob], name, { type: "image/png" });
}

/**
 * Everything needed to send a ticket: its image, the thank-you message and the
 * ways to send them. Render `<TicketSheet {...ticket.sheet} />` off screen: the
 * image is drawn from it ahead of time, because phones only allow copying and
 * sharing at the very moment of the tap.
 *
 * @param {{legs: object[], issued: object, customerName?: string,
 *   phone?: string|null, editedMessage?: string|null, enabled?: boolean}} input
 */
export function useTicket({
  legs,
  issued,
  customerName,
  phone,
  editedMessage = null,
  enabled = true,
}) {
  const sheetRef = useRef(null);
  const [image, setImage] = useState(null); // { url, blob }
  const [failed, setFailed] = useState(false);
  const touch = useMediaQuery("(pointer: coarse)");
  const profile = useQuery({
    queryKey: ["public-web-profile"],
    queryFn: () => apiFetch("/public/web-profile"),
    enabled,
  });
  const contactLines = contactLinesFrom(profile.data);
  const message =
    editedMessage ??
    ticketMessage({
      customerName,
      legs,
      phone: profile.data?.hotline || profile.data?.whatsapp,
    });

  // Never draw a ticket before its contact numbers are on it.
  const drawable = enabled && !!profile.data && legs.length > 0;
  const content = JSON.stringify([legs, issued, contactLines]);
  useEffect(() => {
    setImage(null);
    setFailed(false);
    if (!drawable) return undefined;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const canvas = await toCanvas(sheetRef.current, {
          pixelRatio: 3,
          backgroundColor: "#ffffff",
          skipFonts: true,
        });
        // Not fetch(dataUrl): the page's security policy blocks it.
        const blob = await new Promise((done) => canvas.toBlob(done));
        if (!blob) throw new Error("empty image");
        if (current) setImage({ url: canvas.toDataURL(), blob });
      } catch {
        if (current) setFailed(true);
      }
    }, REDRAW_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [drawable, content]);

  const fileName = `ve-${legs[0]?.code ?? "ve"}.png`;
  const canShare =
    touch &&
    !!image &&
    !!navigator.canShare?.({ files: [pngFile(image, fileName)] });

  async function share() {
    // Some apps take only the image, so the message is ready to paste as well.
    navigator.clipboard?.writeText(message).catch(() => {});
    try {
      await navigator.share({
        files: [pngFile(image, fileName)],
        text: message,
      });
      toast.success("Lời cảm ơn đã copy sẵn, dán vào nếu chat chưa có");
    } catch (err) {
      if (err.name !== "AbortError") {
        toast.error("Máy không chia sẻ được ảnh, hãy dùng Copy ảnh.");
      }
    }
  }

  async function copyImage(done = "Đã copy ảnh vé, dán vào chat với khách") {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": image.blob }),
      ]);
      toast.success(done);
    } catch {
      toast.error("Trình duyệt không cho copy ảnh, hãy dùng Tải ảnh.");
    }
  }

  function download() {
    const a = document.createElement("a");
    a.href = image.url;
    a.download = fileName;
    a.click();
    toast.success("Đã tải ảnh vé");
  }

  return {
    sheet: { ref: sheetRef, legs, issued, contactLines },
    profile,
    contactLines,
    message,
    image,
    failed,
    canShare,
    share,
    copyImage,
    copyMessage: () => copyText(message, "Đã copy lời cảm ơn"),
    download,
    // Opens the customer's chat with the message already typed in.
    whatsappUrl: phoneDigits(phone)
      ? `${whatsappHref(phone)}?text=${encodeURIComponent(message)}`
      : null,
  };
}

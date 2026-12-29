"use client";

/**
 * "Xuất vé": the ticket the office sends customers, as an image plus a
 * thank-you message. Pick the return booking to get the two-column round-trip
 * ticket. Every field is prefilled and editable before sending.
 *
 * On a phone the dialog fills the screen and shows the whole ticket first;
 * tapping it hides everything else for a clean screenshot.
 */
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ExternalLink, MapPin } from "lucide-react";
import { fetchPaginated } from "@/services/admin-api";
import { useIsPhone } from "@/hooks/use-media-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FitWidth,
  TicketSheet,
  issuedStamp,
  legFromBooking,
} from "@/views/admin/bookings/ticket-sheet";
import {
  HiddenTicketSheet,
  TicketSendBar,
} from "@/views/admin/bookings/ticket-send-bar";
import { copyText, useTicket } from "@/views/admin/bookings/use-ticket";

// Room for the hint under the ticket, so both fit on the first screen.
const HINT_PX = 56;

const FIELDS = [
  ["route", "Tuyến (tiêu đề)"],
  ["date", "Ngày (dd/mm/yy)"],
  ["pickupTime", "Giờ đón"],
  ["departureTime", "Giờ xe chạy"],
  ["from", "Đón (From)"],
  ["to", "Trả (To)"],
  ["name", "Tên + SĐT"],
  ["guests", "Số khách"],
  ["unit", "Loại chỗ, VD [2 Cabin DBL]"],
  ["paymentNote", "Ghi chú thanh toán"],
];

function LegEditor({ title, leg, onChange }) {
  return (
    <fieldset className="min-w-0 space-y-2 rounded-admin border border-admin-border p-3">
      <legend className="px-1 text-xs font-semibold uppercase text-admin-muted">
        {title}
      </legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {FIELDS.map(([key, text]) => (
          <div
            key={key}
            className={
              key === "from" || key === "name"
                ? "col-span-2 space-y-1"
                : "space-y-1"
            }
          >
            <Label className="text-xs">{text}</Label>
            <Input
              value={leg[key]}
              onChange={(e) => onChange({ ...leg, [key]: e.target.value })}
              className="md:h-8"
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function MapLinkField({ leg, several, onChange, onCopy }) {
  const id = `map-link-${leg.id}`;
  const url = leg.mapUrl.trim();
  const valid = /^https?:\/\/\S+$/.test(url);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        Link Google Maps điểm đón{several ? ` · ${leg.route}` : ""}
      </Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id={id}
          type="url"
          value={leg.mapUrl}
          onChange={(e) => onChange({ ...leg, mapUrl: e.target.value })}
          placeholder="Dán link Google Maps"
          className="min-w-52 flex-1"
        />
        <Button
          type="button"
          variant="outline"
          disabled={!valid}
          onClick={() => window.open(url, "_blank", "noopener")}
        >
          <ExternalLink className="size-4" />
          Mở xem
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!valid}
          onClick={() => onCopy(url)}
        >
          <MapPin className="size-4" />
          Copy link
        </Button>
      </div>
      {url ? null : (
        <p className="text-xs text-admin-warn">
          {leg.hotelPickup
            ? "Khách được đón tại khách sạn nên tin nhắn không kèm link bản đồ."
            : "Điểm đón này chưa có link chính xác nên tin nhắn không kèm bản đồ. Dán link vào đây, hoặc lưu sẵn trong mục Địa điểm."}
        </p>
      )}
    </div>
  );
}

/** Height of an element, followed while it changes. */
function useHeight() {
  const [node, setNode] = useState(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!node) return undefined;
    const observer = new ResizeObserver(() => setHeight(node.clientHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [setNode, height];
}

/** Only the ticket on white, as large as the screen allows. */
function ScreenshotView({ ticket, height, onClose }) {
  return (
    <button
      type="button"
      autoFocus
      aria-label="Vé toàn màn hình, chạm để quay lại"
      onClick={onClose}
      className="absolute inset-0 z-elevated flex items-center bg-white p-2 outline-none"
    >
      <FitWidth maxHeight={height - 16} maxScale={1.4}>
        {ticket.sheet.legs.map((leg) => (
          <TicketSheet key={leg.id} {...ticket.sheet} ref={null} legs={[leg]} />
        ))}
      </FitWidth>
    </button>
  );
}

export function BookingTicketDialog({ booking, open, onOpenChange }) {
  const isPhone = useIsPhone();
  const [bodyRef, bodyHeight] = useHeight();
  const contentRef = useRef(null);
  const [legs, setLegs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [otherId, setOtherId] = useState("");
  const [issued, setIssued] = useState(() => issuedStamp());
  const [screenshot, setScreenshot] = useState(false);
  // null: the template, kept in step with the ticket fields.
  const [editedMessage, setEditedMessage] = useState(null);
  const ticket = useTicket({
    legs,
    issued,
    customerName: booking?.customer_name,
    phone: booking?.customer_phone,
    editedMessage,
    enabled: open,
  });

  // Fresh form each time the dialog opens; look for the customer's other
  // bookings (same phone) to offer as the return leg.
  useEffect(() => {
    if (!open || !booking) return;
    setLegs([legFromBooking(booking)]);
    setIssued(issuedStamp());
    setOtherId("");
    setEditedMessage(null);
    setCandidates([]);
    setScreenshot(false);
    if (!booking.customer_phone) return;
    let alive = true;
    fetchPaginated("/admin/bookings", {
      page: 1,
      page_size: 20,
      q: booking.customer_phone,
    })
      .then((res) => {
        if (!alive) return;
        const others = (res.items ?? []).filter(
          (b) => b.id !== booking.id && b.status !== "cancelled",
        );
        setCandidates(others);
        // Return trip = the reverse route, on or after this departure.
        const back = others.find(
          (b) =>
            b.route_from === booking.route_to &&
            b.route_to === booking.route_from,
        );
        if (back) pickOther(String(back.id), others);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per open
  }, [open, booking?.id]);

  function pickOther(id, list = candidates) {
    setOtherId(id);
    setEditedMessage(null);
    const main = legFromBooking(booking);
    const other = list.find((b) => String(b.id) === id);
    const next = other ? [main, legFromBooking(other)] : [main];
    next.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    setLegs(next);
  }

  if (!booking) return null;

  const changeLeg = (i) => (next) =>
    setLegs(legs.map((l, j) => (j === i ? next : l)));

  const returnPicker =
    isPhone && !candidates.length ? null : (
      <div className="min-w-64 flex-1 space-y-1">
        <Label htmlFor="ticket-return" className="text-xs">
          Vé chiều còn lại (khứ hồi)
        </Label>
        <select
          id="ticket-return"
          value={otherId}
          onChange={(e) => pickOther(e.target.value)}
          className="h-9 w-full rounded-admin border border-admin-border bg-admin-surface px-2 text-sm max-md:h-11 max-md:text-base"
        >
          <option value="">
            {candidates.length
              ? "Không, chỉ 1 chiều"
              : "Không thấy vé khác cùng SĐT, chỉ 1 chiều"}
          </option>
          {candidates.map((b) => (
            <option key={b.id} value={b.id}>
              {b.booking_code} · {b.route_from ?? b.route_name} →{" "}
              {b.route_to ?? ""} · {b.booking_date}
            </option>
          ))}
        </select>
      </div>
    );

  const problem = ticket.profile.isError ? (
    <p className="text-sm text-admin-danger">
      Không tải được số hotline/WhatsApp để in lên vé.{" "}
      <button
        type="button"
        className="font-semibold underline"
        onClick={() => ticket.profile.refetch()}
      >
        Thử lại
      </button>
    </p>
  ) : ticket.failed ? (
    <p className="text-sm text-admin-danger">
      Không tạo được ảnh vé. Hãy chụp màn hình vé.
    </p>
  ) : null;

  const messageField = (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="ticket-message">Lời nhắn gửi kèm vé (tiếng Anh)</Label>
        {editedMessage != null ? (
          <button
            type="button"
            className="text-xs font-semibold text-admin-primary underline max-md:py-2 max-md:text-sm"
            onClick={() => setEditedMessage(null)}
          >
            Dùng lại mẫu
          </button>
        ) : null}
      </div>
      <Textarea
        id="ticket-message"
        rows={12}
        value={ticket.message}
        onChange={(e) => setEditedMessage(e.target.value)}
      />
    </div>
  );

  const mapFields = legs.map((leg, i) => (
    <MapLinkField
      key={leg.id}
      leg={leg}
      several={legs.length > 1}
      onChange={changeLeg(i)}
      onCopy={(url) => copyText(url, "Đã copy link Google Maps")}
    />
  ));

  const editors = (
    <div
      className={legs.length > 1 ? "grid gap-3 md:grid-cols-2" : "grid gap-3"}
    >
      {legs.map((leg, i) => (
        <LegEditor
          key={leg.id}
          title={legs.length > 1 ? `Cột ${i + 1} · ${leg.code}` : "Nội dung vé"}
          leg={leg}
          onChange={changeLeg(i)}
        />
      ))}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={contentRef}
        size="xl"
        className="max-w-[1180px] max-md:inset-0 max-md:h-dvh max-md:max-h-none max-md:w-full max-md:max-w-none max-md:translate-none max-md:rounded-none max-md:border-0"
        // No keyboard and no focus ring over the ticket when it opens.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          contentRef.current?.focus();
        }}
        onEscapeKeyDown={(e) => {
          if (!screenshot) return;
          e.preventDefault();
          setScreenshot(false);
        }}
      >
        <DialogHeader className="max-md:px-4 max-md:py-3.5">
          <DialogTitle>Xuất vé · {booking.booking_code}</DialogTitle>
        </DialogHeader>

        {isPhone ? (
          <>
            <DialogBody ref={bodyRef} className="space-y-5 px-3 pb-6 pt-2">
              {problem}
              <div className="space-y-2">
                {legs.map((leg) => (
                  <button
                    key={leg.id}
                    type="button"
                    aria-label={`Vé ${leg.code}, chạm để xem toàn màn hình`}
                    className="block w-full"
                    onClick={() => setScreenshot(true)}
                  >
                    <FitWidth maxHeight={Math.max(bodyHeight - HINT_PX, 320)}>
                      <TicketSheet {...ticket.sheet} ref={null} legs={[leg]} />
                    </FitWidth>
                  </button>
                ))}
                <p className="text-center text-sm text-admin-muted">
                  Chạm vào vé để chụp màn hình cho gọn
                </p>
              </div>
              {returnPicker}
              {messageField}
              {mapFields}
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-admin-md border border-admin-border-strong px-3 text-sm font-semibold text-admin-ink">
                  Sửa nội dung in trên vé
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="pt-3">{editors}</div>
              </details>
            </DialogBody>
            <TicketSendBar
              ticket={ticket}
              className="shrink-0 border-t border-admin-border px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2"
            />
          </>
        ) : (
          <DialogBody className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              {returnPicker}
              <TicketSendBar ticket={ticket} className="w-[26rem]" />
            </div>
            {problem}
            <div className="rounded-admin border border-admin-border bg-white p-3">
              <FitWidth>
                <TicketSheet {...ticket.sheet} ref={null} />
              </FitWidth>
            </div>
            {mapFields}
            {messageField}
            <p className="text-xs text-admin-muted">
              Sửa trực tiếp bên dưới (giờ đón, điểm đón, ghi chú…), ảnh vé cập
              nhật ngay.
            </p>
            {editors}
          </DialogBody>
        )}

        <HiddenTicketSheet ticket={ticket} />
        {screenshot ? (
          <ScreenshotView
            ticket={ticket}
            height={contentRef.current?.clientHeight ?? 0}
            onClose={() => setScreenshot(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

"use client";

/** Tickets the assistant just issued: image and thank-you message, ready to send. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { adminGet } from "@/services/admin-api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingTicketDialog } from "@/views/admin/bookings/booking-ticket-dialog";
import {
  issuedStamp,
  TICKET_WIDTH,
  legFromBooking,
} from "@/views/admin/bookings/ticket-sheet";
import {
  HiddenTicketSheet,
  TicketSendBar,
} from "@/views/admin/bookings/ticket-send-bar";
import { useTicket } from "@/views/admin/bookings/use-ticket";

/** Both ways of one customer belong on one ticket; anything else stays apart. */
function groupTrips(bookings) {
  const groups = [];
  for (const booking of bookings) {
    const there = groups.find(
      ([first, ...rest]) =>
        !rest.length &&
        first.customer_phone === booking.customer_phone &&
        first.route_from === booking.route_to &&
        first.route_to === booking.route_from,
    );
    if (there) there.push(booking);
    else groups.push([booking]);
  }
  return groups;
}

function TicketToSend({ bookings, scrollHere }) {
  const [editing, setEditing] = useState(false);
  const sectionRef = useRef(null);
  useEffect(() => {
    if (scrollHere) sectionRef.current.scrollIntoView({ block: "start" });
  }, [scrollHere]);
  const [first] = bookings;
  const legs = useMemo(
    () =>
      bookings
        .map(legFromBooking)
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey)),
    [bookings],
  );
  const issued = useMemo(() => issuedStamp(first.created_at), [first]);
  const ticket = useTicket({
    legs,
    issued,
    customerName: first.customer_name,
    phone: first.customer_phone,
  });

  const width = legs.length * TICKET_WIDTH;

  return (
    <section
      ref={sectionRef}
      aria-label={`Vé ${legs.map((l) => l.code).join(", ")}`}
      className="space-y-3 rounded-admin-md border border-admin-border bg-admin-surface p-3"
    >
      {ticket.failed || ticket.profile.isError ? (
        <p className="text-sm text-admin-danger">
          Vé đã tạo nhưng chưa vẽ được ảnh. Bấm Mở vé để thử lại.
        </p>
      ) : ticket.image ? (
        // A real image, so a long press on a phone can save or share it too.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={ticket.image.url}
          alt={`Ảnh vé ${legs.map((l) => l.code).join(", ")}`}
          className="mx-auto w-full"
          style={{ maxWidth: width }}
        />
      ) : (
        <Skeleton
          className="mx-auto w-full"
          style={{ maxWidth: width, aspectRatio: `${width} / 556` }}
        />
      )}
      <TicketSendBar ticket={ticket} />
      <p className="max-h-60 overflow-y-auto whitespace-pre-line break-words rounded-admin-sm bg-admin-bg px-3 py-2 text-sm text-admin-ink">
        {ticket.message}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => setEditing(true)}
      >
        <Pencil />
        Mở vé, sửa trước khi gửi
      </Button>
      <HiddenTicketSheet ticket={ticket} />
      <BookingTicketDialog
        booking={first}
        open={editing}
        onOpenChange={setEditing}
      />
    </section>
  );
}

/** `latest`: just issued, so bring the first one into view. */
export function TicketsReady({ ids, latest }) {
  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["admin-booking", id],
      queryFn: () => adminGet(`/admin/bookings/${id}`),
    })),
  });
  if (results.some((r) => r.isError)) {
    return (
      <p className="text-sm text-admin-danger">
        Vé đã tạo nhưng không tải được để hiện ở đây.{" "}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() =>
            results.filter((r) => r.isError).forEach((r) => r.refetch())
          }
        >
          Thử lại
        </button>
      </p>
    );
  }
  if (results.some((r) => !r.data)) {
    return <Skeleton className="h-40 w-full" />;
  }
  // Cancelled or deleted since then: no longer something to send.
  const bookings = results
    .map((r) => r.data)
    .filter((b) => b.status !== "cancelled");
  return groupTrips(bookings).map((group, i) => (
    <TicketToSend
      key={group[0].id}
      bookings={group}
      scrollHere={latest && i === 0}
    />
  ));
}

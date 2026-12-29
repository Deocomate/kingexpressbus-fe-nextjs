"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CircleAlert, CircleCheck, Clock } from "lucide-react";
import { ApiError } from "@/services/api-base";
import { checkTicket } from "@/services/booking-api";
import { formatIsoDate, todayIso } from "@/utils/client-format";
import { cn } from "@/utils/cn";

function stateOf(ticket) {
  if (ticket.status === "cancelled") return "cancelled";
  if (ticket.status === "pending") return "pending";
  if (ticket.status === "completed" || ticket.booking_date < todayIso()) return "used";
  return "valid";
}

const LOOK = {
  valid: [CircleCheck, "border-emerald-600 bg-emerald-50"],
  used: [Clock, "border-ink bg-panel"],
  pending: [Clock, "border-brand-500 bg-brand-100"],
  cancelled: [CircleAlert, "border-danger bg-rose-50"],
  not_found: [CircleAlert, "border-danger bg-rose-50"],
  error: [CircleAlert, "border-ink bg-panel"],
};

/**
 * Asked from the browser, not the server: the API limits guessing of codes per
 * visitor address.
 */
export function TicketCheck({ code }) {
  const t = useTranslations("client.ticket_check");
  const [result, setResult] = useState(null); // { state, ticket? }

  useEffect(() => {
    let alive = true;
    checkTicket(code)
      .then((ticket) => alive && setResult({ state: stateOf(ticket), ticket }))
      .catch((err) => {
        const missing = err instanceof ApiError && err.status === 404;
        if (alive) setResult({ state: missing ? "not_found" : "error" });
      });
    return () => {
      alive = false;
    };
  }, [code]);

  if (!result) return <p role="status">{t("loading")}</p>;

  const { state, ticket } = result;
  const [Icon, look] = LOOK[state];
  const facts = ticket
    ? [
        [t("route"), [ticket.route_from, ticket.route_to].filter(Boolean).join(" - ") || ticket.route_name],
        [t("date"), formatIsoDate(ticket.booking_date)],
        [
          t("pickup_time"),
          ticket.pickup_time === ticket.trip_start_time ? null : ticket.pickup_time?.slice(0, 5),
        ],
        [t("time"), ticket.trip_start_time?.slice(0, 5)],
        [t("pickup"), ticket.pickup_stop_name ?? t("hotel_pickup")],
        [t("dropoff"), ticket.dropoff_stop_name],
        [
          t("tickets"),
          [ticket, ...ticket.extra_tickets].map((x) => `${x.quantity} × ${x.bus_name ?? ""}`).join(", "),
        ],
        [t("passenger"), ticket.passenger],
      ].filter(([, value]) => value)
    : [];

  return (
    <div className="space-y-6">
      <div role="status" className={cn("flex items-start gap-3 border-l-4 px-4 py-4", look)}>
        <Icon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-xl font-semibold leading-tight">{t(`${state}_title`)}</p>
          <p className="mt-1">{t(`${state}_text`)}</p>
        </div>
      </div>
      {facts.length ? (
        <dl className="ksb-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

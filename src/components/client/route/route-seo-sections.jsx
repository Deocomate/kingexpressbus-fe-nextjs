import Link from "next/link";
import { ArrowRight, ChevronDown, ExternalLink, MapPin } from "lucide-react";
import { googleMapsSearchUrl } from "@/lib/seo";
import { formatMoney } from "@/utils/client-format";
import { isHanoi } from "@/utils/hanoi";

/**
 * Route-page content below the trip list: facts, admin copy, stops with map
 * links, FAQ and related routes. Everything is built from real route data so
 * each route page carries unique, crawlable text for "xe giường nằm A - B".
 */

/** Address only when it adds something beyond the stop name. */
function distinctAddress(stop) {
  const address = stop.address?.trim();
  return address && address !== stop.name?.trim() ? address : null;
}

/**
 * Question/answer pairs shared by the visible FAQ and the FAQPage JSON-LD.
 * Questions without data behind them are skipped.
 *
 * @param {Function} t - translator scoped to `client.route_show.seo`
 * @param {object} ctx
 */
export function buildRouteFaq(t, ctx) {
  const { name, origin, destination, route, duration, price, dateLabel, trips, pickups, dropoffs, hotline } =
    ctx;
  const items = [];
  if (price) {
    items.push({
      question: t("faq_price_q", { name }),
      answer: t("faq_price_a", { name, price }),
    });
  }
  if (duration) {
    items.push({
      question: t("faq_duration_q", { origin, destination }),
      answer:
        t("faq_duration_a", { name, duration }) +
        (route.distance_km ? t("faq_distance_a", { km: route.distance_km }) : ""),
    });
  }
  if (trips.count > 0) {
    items.push({
      question: t("faq_times_q", { name }),
      answer: t("faq_times_a", {
        name,
        date: dateLabel,
        count: trips.count,
        times: trips.times.join(", "),
      }),
    });
  }
  if (pickups.length > 0) {
    items.push({
      question: t("faq_pickup_q", { name }),
      answer:
        t("faq_pickup_a", {
          places: pickups
            .map((stop) => {
              const address = distinctAddress(stop);
              return address ? `${stop.name} (${address})` : stop.name;
            })
            .join("; "),
        }) + (route.available_hotel_pickup ? t("faq_hotel_pickup_a") : ""),
    });
  }
  if (isHanoi(destination) && dropoffs.length > 0) {
    items.push({
      question: t("faq_hanoi_dropoff_q", { name }),
      answer: t("faq_hanoi_dropoff_a", {
        places: dropoffs.map((stop) => stop.name).join("; "),
      }),
    });
  }
  items.push({
    question: t("faq_booking_q", { name }),
    answer:
      t("faq_booking_a", { name }) + (hotline ? t("faq_booking_hotline_a", { hotline }) : ""),
  });
  return items;
}

export function RouteOverviewSection({ t, routeName, intro, facts, contentHtml }) {
  return (
    <section className="ksb-section border-t border-line bg-surface">
      <div className="ksb-container grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <h2 className="ksb-heading-md text-ink">
            {t("overview_title", { name: routeName })}
          </h2>
          <p className="mt-4 text-base leading-8 text-slate-700">{intro}</p>
          {contentHtml ? (
            <div
              className="ksb-prose mt-6 max-w-none"
              // Sanitized server-side by the API (nh3 allowlist).
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          ) : null}
        </div>
        <dl className="h-fit divide-y divide-line rounded-panel border border-line bg-page">
          {facts.map((fact) => (
            <div key={fact.label} className="flex items-start justify-between gap-4 px-5 py-3.5">
              <dt className="text-sm text-muted">{fact.label}</dt>
              <dd className="text-right text-sm font-semibold text-ink">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function StopList({ title, stops, mapLabel, note }) {
  if (!stops.length) return null;
  return (
    <div>
      <h3 className="text-lg font-extrabold text-ink">{title}</h3>
      <ul className="mt-4 space-y-3">
        {stops.map((stop) => {
          const address = distinctAddress(stop);
          const mapUrl = googleMapsSearchUrl(stop.name, address, stop.province_name);
          return (
            <li
              key={stop.stop_id}
              className="flex items-start gap-3 rounded-panel border border-line bg-surface p-4"
            >
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{stop.name}</p>
                {address ? <p className="mt-1 text-sm text-muted">{address}</p> : null}
                <p className="mt-1 text-xs text-muted">
                  {[stop.district_name, stop.province_name].filter(Boolean).join(", ")}
                </p>
              </div>
              {mapUrl ? (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                >
                  {mapLabel}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>
      {note ? <p className="mt-3 text-sm font-medium text-amber-800">{note}</p> : null}
    </div>
  );
}

export function RouteStopsSection({ t, routeName, destination, pickups, dropoffs }) {
  if (!pickups.length && !dropoffs.length) return null;
  return (
    <section className="ksb-section border-t border-line">
      <div className="ksb-container">
        <h2 className="ksb-heading-md text-ink">{t("stops_title", { name: routeName })}</h2>
        <p className="mt-2 text-sm text-muted">{t("stops_hint")}</p>
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <StopList title={t("pickups_title")} stops={pickups} mapLabel={t("map_link")} />
          <StopList
            title={t("dropoffs_title")}
            stops={dropoffs}
            mapLabel={t("map_link")}
            note={isHanoi(destination) ? t("dropoffs_hanoi_note") : null}
          />
        </div>
      </div>
    </section>
  );
}

export function RouteFaqSection({ t, routeName, items }) {
  if (!items.length) return null;
  return (
    <section className="ksb-section border-t border-line bg-surface">
      <div className="ksb-container max-w-4xl">
        <h2 className="ksb-heading-md text-ink">{t("faq_title", { name: routeName })}</h2>
        <div className="mt-6 divide-y divide-line rounded-panel border border-line bg-page">
          {items.map((item, index) => (
            <details key={item.question} className="group px-5 py-4" open={index === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <h3 className="text-base">{item.question}</h3>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 leading-7 text-slate-700">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function RelatedRoutesSection({ t, tRoute, routes, routesIndexHref, locale, contactLabel }) {
  if (!routes.length) return null;
  return (
    <section className="ksb-section border-t border-line">
      <div className="ksb-container">
        <h2 className="ksb-heading-md text-ink">{t("related_title")}</h2>
        <p className="mt-2 text-sm text-muted">{t("related_subtitle")}</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {routes.map((item) => (
            <li key={item.id}>
              <Link
                href={`${routesIndexHref}/${item.slug}`}
                className="group flex h-full items-center justify-between gap-3 rounded-panel border border-line bg-surface p-4 transition hover:border-line-strong"
              >
                <span className="min-w-0">
                  <span className="block font-semibold text-ink group-hover:text-brand-700">
                    {tRoute("h1", { name: item.name })}
                  </span>
                  <span className="ksb-price mt-1 block text-sm font-bold">
                    {item.price_default > 0 ? formatMoney(item.price_default, locale) : contactLabel}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

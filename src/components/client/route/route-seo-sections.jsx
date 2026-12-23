import { RouteBoard } from "@/components/client/route/route-board";
import { FaqList } from "@/components/client/ui/faq-list";
import { cn } from "@/utils/cn";
import { mapsSearchUrl, stopPlace } from "@/utils/stop-map";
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
    <section className="ksb-section border-t border-line">
      <div className="ksb-container grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <div className="min-w-0">
          <h2 className="ksb-heading-md">{t("overview_title", { name: routeName })}</h2>
          <p className="mt-4 max-w-prose">{intro}</p>
          {contentHtml ? (
            <div
              className="ksb-prose mt-4"
              // Sanitized server-side by the API (nh3 allowlist).
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          ) : null}
        </div>
        <dl className="ksb-facts h-fit">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function StopList({ title, stops, mapLabel, note, dropoff = false }) {
  if (!stops.length) return null;
  return (
    <div>
      <h3 className="ksb-heading-sm mb-2">{title}</h3>
      <ul className="border-t border-line">
        {stops.map((stop) => {
          const address = distinctAddress(stop);
          const place = stopPlace(stop, stop.province_name);
          return (
            <li
              key={stop.stop_id}
              className="flex items-start gap-3 border-b border-line py-3"
            >
              <span
                className={cn(
                  "mt-1 h-4 w-4 shrink-0 rounded-full border-[3px]",
                  dropoff ? "border-dropoff bg-dropoff" : "border-ink",
                )}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{stop.name}</p>
                {address ? <p className="text-sm text-muted">{address}</p> : null}
              </div>
              {place ? (
                <a
                  href={mapsSearchUrl(place.query)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${mapLabel}: ${stop.name}`}
                  className="ksb-link shrink-0"
                >
                  {mapLabel}
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>
      {note ? <p className="ksb-note mt-4">{note}</p> : null}
    </div>
  );
}

export function RouteStopsSection({ t, routeName, destination, pickups, dropoffs }) {
  if (!pickups.length && !dropoffs.length) return null;
  return (
    <section className="ksb-section border-t border-line">
      <div className="ksb-container">
        <h2 className="ksb-heading-md">{t("stops_title", { name: routeName })}</h2>
        <div className="mt-6 grid gap-10 md:grid-cols-2 lg:gap-20">
          <StopList title={t("pickups_title")} stops={pickups} mapLabel={t("map_link")} />
          <StopList
            title={t("dropoffs_title")}
            stops={dropoffs}
            mapLabel={t("map_link")}
            note={isHanoi(destination) ? t("dropoffs_hanoi_note") : null}
            dropoff
          />
        </div>
      </div>
    </section>
  );
}

export function RouteFaqSection({ t, routeName, items }) {
  if (!items.length) return null;
  return (
    <section className="ksb-section border-t border-line">
      <div className="ksb-container grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
        <h2 className="ksb-heading-md">{t("faq_title", { name: routeName })}</h2>
        <FaqList items={items} />
      </div>
    </section>
  );
}

export function RelatedRoutesSection({ t, routes, routesIndexHref, locale, labels }) {
  if (!routes.length) return null;
  return (
    <section className="ksb-section border-t border-line">
      <div className="ksb-container">
        <h2 className="ksb-heading-md mb-6">{t("related_title")}</h2>
        <RouteBoard
          routes={routes}
          baseHref={routesIndexHref}
          locale={locale}
          labels={labels}
        />
      </div>
    </section>
  );
}

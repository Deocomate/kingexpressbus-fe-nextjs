"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ApiError } from "@/services/api-base";
import { getMe, logout } from "@/services/client-auth";
import { listMyBookings, getTripDetail } from "@/services/booking-api";
import { BookingCard } from "@/components/client/booking/booking-card";
import {
  FeedbackEmpty,
  FeedbackError,
  FeedbackLoading,
} from "@/components/client/ui/feedback-state";
import { PageHero } from "@/components/client/ui/page-hero";
import { cn } from "@/utils/cn";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatMoney } from "@/utils/client-format";

function tripKey(tripId, bookingDate) {
  return `${tripId}::${bookingDate}`;
}
function isUpcoming(booking, today) {
  return new Date(booking.booking_date) >= today;
}

export function ProfileBookings({ locale }) {
  const t = useTranslations("client.profile_page");
  const tCommon = useTranslations("client.common");
  const tNav = useTranslations("client.nav");
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState(null);
  const [tripsByKey, setTripsByKey] = useState(new Map());
  const [tab, setTab] = useState("upcoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const me = await getMe();
        if (cancelled) return;
        if (!me) {
          router.replace(
            `${localePath(locale, CLIENT_ROUTES.login)}?redirect_to=${encodeURIComponent(pathname)}`,
          );
          return;
        }
        const myBookings = await listMyBookings();
        if (cancelled) return;
        setUser(me);
        setBookings(myBookings);
        const uniqueKeys = new Map();
        for (const booking of myBookings) {
          uniqueKeys.set(tripKey(booking.trip_id, booking.booking_date), {
            tripId: booking.trip_id,
            date: booking.booking_date,
          });
        }
        const entries = await Promise.all(
          Array.from(uniqueKeys.entries()).map(
            async ([key, { tripId, date }]) => {
              try {
                const trip = await getTripDetail(tripId, date);
                return [key, trip];
              } catch {
                return [key, null];
              }
            },
          ),
        );
        if (cancelled) return;
        setTripsByKey(new Map(entries));
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace(
            `${localePath(locale, CLIENT_ROUTES.login)}?redirect_to=${encodeURIComponent(pathname)}`,
          );
          return;
        }
        setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const { upcomingBookings, historyBookings, stats, preferredRoutes } =
    useMemo(() => {
      if (!bookings) {
        return {
          upcomingBookings: [],
          historyBookings: [],
          stats: {
            total: 0,
            upcoming: 0,
            completed: 0,
            totalSpent: 0,
          },
          preferredRoutes: [],
        };
      }
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const toCardData = (booking) => {
        const trip =
          tripsByKey.get(tripKey(booking.trip_id, booking.booking_date)) ??
          null;
        const pickupStop =
          trip?.stops.find((s) => s.stop_id === booking.pickup_stop_id) ?? null;
        const dropoffStop =
          trip?.stops.find((s) => s.stop_id === booking.dropoff_stop_id) ??
          null;
        return {
          status: booking.status,
          bookingCode: booking.booking_code,
          routeName: trip?.route_name ?? tCommon("not_available"),
          routeSlug: trip?.route_slug ?? "",
          bookingDate: booking.booking_date,
          startTime: trip?.start_time?.slice(0, 5) ?? null,
          pickupName: pickupStop?.name ?? null,
          dropoffName: dropoffStop?.name ?? null,
          totalPrice: booking.total_price,
        };
      };
      const upcoming = [];
      const history = [];
      let completedCount = 0;
      let totalSpent = 0;
      const routeCounts = new Map();
      for (const booking of bookings) {
        if (isUpcoming(booking, today)) {
          upcoming.push(toCardData(booking));
        } else {
          history.push(toCardData(booking));
        }
        if (booking.status === "completed") completedCount += 1;
        if (booking.status === "confirmed" || booking.status === "completed")
          totalSpent += booking.total_price;
        const trip = tripsByKey.get(
          tripKey(booking.trip_id, booking.booking_date),
        );
        if (trip?.route_slug) {
          const existing = routeCounts.get(trip.route_slug);
          routeCounts.set(trip.route_slug, {
            name: trip.route_name,
            count: (existing?.count ?? 0) + 1,
          });
        }
      }
      const preferred = Array.from(routeCounts.entries())
        .map(([slug, { name, count }]) => ({
          slug,
          name,
          count,
        }))
        .sort((a, b) => b.count - a.count);
      return {
        upcomingBookings: upcoming,
        historyBookings: history,
        stats: {
          total: bookings.length,
          upcoming: upcoming.length,
          completed: completedCount,
          totalSpent,
        },
        preferredRoutes: preferred,
      };
    }, [bookings, tripsByKey, tCommon]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      // Best-effort clear.
    } finally {
      router.push(localePath(locale, CLIENT_ROUTES.home));
      router.refresh();
    }
  }

  if (loading) {
    return (
      <main className="ksb-section">
        <div className="ksb-container max-w-lg">
          <FeedbackLoading label={t("loading")} />
        </div>
      </main>
    );
  }
  if (error || !bookings || !user) {
    return (
      <main className="ksb-section">
        <div className="ksb-container max-w-lg">
          <FeedbackError
            title={t("load_error.title")}
            description={t("load_error.description")}
            action={
              <button
                type="button"
                className="ksb-btn-primary"
                onClick={() => window.location.reload()}
              >
                {t("load_error.retry")}
              </button>
            }
          />
        </div>
      </main>
    );
  }

  const visibleBookings =
    tab === "upcoming" ? upcomingBookings : historyBookings;

  const totals = [
    { key: "total_tickets", value: stats.total.toLocaleString("vi-VN") },
    { key: "completed", value: stats.completed.toLocaleString("vi-VN") },
    { key: "spending", value: formatMoney(stats.totalSpent, locale) },
  ];
  const tabs = [
    { key: "upcoming", count: upcomingBookings.length },
    { key: "history", count: historyBookings.length },
  ];

  return (
    <main>
      <PageHero
        title={t("hero.greeting", { name: user.name ?? t("default_user_name") })}
        description={[user.email, user.phone].filter(Boolean).join(" · ")}
      />
      <section className="ksb-section pt-8 md:pt-10">
        <div className="ksb-container grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-20">
          <div className="min-w-0">
            <div className="flex gap-6 border-b-2 border-ink">
              {tabs.map(({ key, count }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  aria-pressed={tab === key}
                  className={cn("ksb-tab", tab === key && "ksb-tab--active")}
                >
                  {t(`tabs.${key}`)} ({count})
                </button>
              ))}
            </div>
            <div id={tab === "history" ? "history" : undefined}>
              {visibleBookings.length > 0 ? (
                visibleBookings.map((booking) => (
                  <BookingCard
                    key={booking.bookingCode}
                    locale={locale}
                    booking={booking}
                    type={tab}
                  />
                ))
              ) : (
                <div className="py-10">
                  <FeedbackEmpty
                    title={t(`empty_${tab}.title`)}
                    action={
                      tab === "upcoming" ? (
                        <Link
                          href={localePath(locale, CLIENT_ROUTES.routesIndex)}
                          className="ksb-btn-primary"
                        >
                          {t("empty_upcoming.cta")}
                        </Link>
                      ) : null
                    }
                  />
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-10">
            <dl className="ksb-facts">
              {totals.map(({ key, value }) => (
                <div key={key}>
                  <dt>{t(`stats.${key}`)}</dt>
                  <dd className="ksb-time text-2xl leading-none">{value}</dd>
                </div>
              ))}
            </dl>
            {preferredRoutes.length > 0 ? (
              <div>
                <h2 className="ksb-heading-sm mb-2">{t("preferred_routes.title")}</h2>
                <ul className="divide-y divide-line border-y border-line">
                  {preferredRoutes.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={`${localePath(locale, CLIENT_ROUTES.routesIndex)}/${item.slug}`}
                        className="flex min-h-[48px] items-center justify-between gap-3 hover:bg-brand-50"
                      >
                        {item.name}
                        <span className="text-muted">{item.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="flex flex-col items-start gap-3">
              <Link href={localePath(locale, CLIENT_ROUTES.contact)} className="ksb-link">
                {t("support_cta")}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="min-h-[44px] text-muted hover:text-ink disabled:opacity-60"
              >
                {tNav("logout")}
              </button>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}

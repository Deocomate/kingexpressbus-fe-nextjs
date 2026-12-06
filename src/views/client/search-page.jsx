import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listRoutes } from "@/services/booking-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { buildPageMetadata } from "@/lib/seo";
import { todayIso } from "@/utils/client-format";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";

/**
 * `/tim-kiem` search redirect: given origin/destination province ids and a
 * departure date, resolve the matching route and redirect to the route page.
 * Exists mainly for bookmarked `/tim-kiem?...` links; search-bar already
 * resolves client-side. Only province-level ids are honored.
 */
export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "client.routes.index",
  });
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.search,
    noIndex: true,
  });
}

export default async function SearchRedirectPage({ params, searchParams }) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  const originId = sp.origin_id ? Number(sp.origin_id) : null;
  const destinationId = sp.destination_id ? Number(sp.destination_id) : null;
  const date =
    sp.date ?? sp.departure_date ?? todayIso();
  if (originId && destinationId) {
    const routes = await listRoutes({
      originProvinceId: originId,
      destinationProvinceId: destinationId,
    });
    const route = routes[0];
    if (route) {
      redirect(
        `${localePath(locale, CLIENT_ROUTES.routesIndex)}/${route.slug}?date=${date}`,
      );
    }
  }
  const [t, tRoutes] = await Promise.all([
    getTranslations("client.route_show.search"),
    getTranslations("client.routes.index"),
  ]);
  return (
    <main className="ksb-section">
      <div className="mx-auto max-w-xl px-4">
        <FeedbackEmpty
          title={t("no_route_found")}
          action={
            <a
              href={localePath(locale, CLIENT_ROUTES.routesIndex)}
              className="ksb-btn-primary px-6 text-sm"
            >
              {tRoutes("view_all_routes")}
            </a>
          }
        />
      </div>
    </main>
  );
}

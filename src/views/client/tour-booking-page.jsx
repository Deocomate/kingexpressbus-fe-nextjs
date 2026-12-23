import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ApiError } from "@/services/api-base";
import { getTourBySlug, listTours } from "@/services/tour-api";
import { TourBookingForm } from "@/components/client/tour/tour-booking-form";
import { PageHero } from "@/components/client/ui/page-hero";
import { buildPageMetadata } from "@/lib/seo";
import { CLIENT_ROUTES } from "@/services/client-routes";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "client.tours.booking",
  });
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.tourBooking,
    noIndex: true,
  });
}

export default async function TourBookingPage({ params, searchParams }) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("client.tours.booking");

  let tour;
  try {
    if (query.tour) {
      tour = await getTourBySlug(query.tour);
    } else {
      const tours = await listTours();
      if (!tours.length) notFound();
      tour = await getTourBySlug(tours[0].slug);
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  return (
    <main className="ksb-page-has-action-bar">
      <PageHero title={t("title")} description={tour.name} />
      <section className="ksb-container ksb-section">
        <TourBookingForm tour={tour} locale={locale} />
      </section>
    </main>
  );
}

import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ApiError } from "@/services/api-base";
import { getHotelBySlug, listHotels } from "@/services/hotel-api";
import { HotelBookingForm } from "@/components/client/hotel/hotel-booking-form";
import { PageHero } from "@/components/client/ui/page-hero";
import { buildPageMetadata } from "@/lib/seo";
import { CLIENT_ROUTES } from "@/services/client-routes";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "client.hotels.booking",
  });
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.hotelBooking,
    noIndex: true,
  });
}

export default async function HotelBookingPage({ params, searchParams }) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("client.hotels.booking");

  let hotel;
  try {
    if (query.hotel) {
      hotel = await getHotelBySlug(query.hotel);
    } else {
      const hotels = await listHotels();
      if (!hotels.length) notFound();
      hotel = await getHotelBySlug(hotels[0].slug);
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  return (
    <main className="ksb-page-has-action-bar">
      <PageHero title={t("title")} description={hotel.name} />
      <section className="ksb-container ksb-section">
        <HotelBookingForm
          hotel={hotel}
          locale={locale}
          initialRoomId={query.room_id}
          initialCheckIn={query.check_in}
          initialCheckOut={query.check_out}
        />
      </section>
    </main>
  );
}

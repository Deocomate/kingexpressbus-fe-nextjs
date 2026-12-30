import { getTranslations, setRequestLocale } from "next-intl/server";
import { BusGallery } from "@/components/client/bus/bus-gallery";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";
import { PageHero } from "@/components/client/ui/page-hero";
import { JsonLd, buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { listBuses } from "@/services/booking-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { busPictureGroups } from "@/utils/bus-pictures";

async function loadGroups() {
  return busPictureGroups(await listBuses().catch(() => []));
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const [t, groups] = await Promise.all([
    getTranslations({ locale, namespace: "client.bus_pictures" }),
    loadGroups(),
  ]);
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.busPictures,
    images: groups[0]?.images[0],
  });
}

/** Photos of each bus type, made to be sent to customers as one link. */
export default async function BusPicturesPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tNav, groups] = await Promise.all([
    getTranslations("client.bus_pictures"),
    getTranslations("client.nav"),
    loadGroups(),
  ]);

  return (
    <main>
      <JsonLd
        data={buildBreadcrumbJsonLd({
          name: t("title"),
          locale,
          items: [
            { name: tNav("home"), path: CLIENT_ROUTES.home },
            { name: t("title"), path: CLIENT_ROUTES.busPictures },
          ],
        })}
      />
      <PageHero
        title={t("title")}
        description={t("subtitle")}
        breadcrumbs={[
          { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: t("title") },
        ]}
      />
      <div className="ksb-container py-8 md:py-12">
        {groups.length === 0 ? (
          <FeedbackEmpty title={t("empty")} />
        ) : (
          <>
            {/* Plain anchors: the address bar then holds the link to that bus type. */}
            <nav aria-label={t("types")} className="mb-10 flex flex-wrap gap-2">
              {groups.map((group) => (
                <a
                  key={group.key}
                  href={`#${group.key}`}
                  className="inline-flex min-h-11 items-center rounded-control border border-line-strong px-4 font-medium hover:bg-brand-100"
                >
                  {t(`names.${group.key}`)}
                </a>
              ))}
            </nav>
            <div className="space-y-12 md:space-y-16">
              {groups.map((group, index) => (
                <section key={group.key} id={group.key} className="scroll-mt-20">
                  <h2 className="ksb-heading-md">{t(`names.${group.key}`)}</h2>
                  <p className="mb-4 mt-1 max-w-2xl text-muted">{t(`notes.${group.key}`)}</p>
                  <BusGallery
                    name={t(`names.${group.key}`)}
                    images={group.images}
                    priority={index === 0}
                  />
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

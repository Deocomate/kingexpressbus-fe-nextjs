import { getTranslations, setRequestLocale } from "next-intl/server";
import { Photo } from "@/components/client/photos/photo";
import { PageHero } from "@/components/client/ui/page-hero";
import credits from "@/data/place-photos.json";
import { buildPageMetadata } from "@/lib/seo";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { photoSrc } from "@/utils/place-covers";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "client.photos.credits" });
  return buildPageMetadata({
    title: t("title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.photoCredits,
  });
}

/** Attribution the photo licences ask for: title, author, source, licence, changes. */
export default async function PhotoCreditsPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tNav] = await Promise.all([
    getTranslations("client.photos"),
    getTranslations("client.nav"),
  ]);
  return (
    <main>
      <PageHero
        title={t("credits.title")}
        description={t("credits.description")}
        breadcrumbs={[
          { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: t("credits.title") },
        ]}
      />
      <section className="ksb-container ksb-section">
        <ul className="grid gap-x-12 lg:grid-cols-2">
          {Object.entries(credits).map(([key, photo]) => (
            <li key={key} className="flex gap-4 border-b border-line py-4">
              <div className="relative h-20 w-28 shrink-0 bg-panel">
                <Photo
                  src={photoSrc(key)}
                  alt={t(`items.${key}.alt`)}
                  sizes="7rem"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="font-semibold">{t(`items.${key}.caption`)}</p>
                <p className="break-words text-sm text-muted">{photo.title}</p>
                <p className="text-sm">{t("by", { author: photo.author })}</p>
                <p className="flex flex-wrap gap-x-5 text-sm">
                  <a href={photo.source} target="_blank" rel="noopener noreferrer" className="ksb-link">
                    {t("credits.source")}
                  </a>
                  <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" className="ksb-link">
                    {photo.license}
                  </a>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

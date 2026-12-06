import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getWebProfile, resolveCmsPageContent } from "@/services/client-api";
import { listProvinces } from "@/services/booking-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { CmsPageHero } from "@/components/client/cms-page/cms-page-hero";
import { CmsPageSidebar } from "@/components/client/cms-page/cms-page-sidebar";
import { buildPageMetadata } from "@/lib/seo";

/**
 * Resolves title/description for the two supported fallback slugs
 * (see `resolveCmsPageContent` in client-api for why only these two).
 */
async function resolvePageMeta(locale, slug) {
  if (slug === "gioi-thieu") {
    const t = await getTranslations({
      locale,
      namespace: "client.about",
    });
    return {
      title: t("meta.title"),
      description: t("meta.description"),
    };
  }
  if (slug === "chinh-sach") {
    const t = await getTranslations({
      locale,
      namespace: "client.page",
    });
    return {
      title: t("policy.title"),
      description: t("policy.description"),
    };
  }
  return null;
}
export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const meta = await resolvePageMeta(locale, slug);
  if (!meta) return {};
  return buildPageMetadata({
    title: meta.title,
    description: meta.description,
    locale,
    path: `${CLIENT_ROUTES.page}/${slug}`,
  });
}
export default async function CmsPage({ params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const meta = await resolvePageMeta(locale, slug);
  if (!meta) notFound();
  const [t, tNav, webProfile, provinces] = await Promise.all([
    getTranslations({
      locale,
      namespace: "client.page_view",
    }),
    getTranslations({ locale, namespace: "client.nav" }),
    getWebProfile(),
    listProvinces(),
  ]);
  const content = resolveCmsPageContent(webProfile, slug);
  if (!content) notFound();
  const updatedAtDisplay = null; // WebProfile doesn't expose an `updated_at` timestamp publicly; Shown only when one is present.

  return (
    <main>
      <CmsPageHero
        t={t}
        locale={locale}
        provinces={provinces}
        title={meta.title}
        updatedAtDisplay={updatedAtDisplay}
        breadcrumbs={[
          { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: meta.title },
        ]}
      />
      <section className="ksb-section">
        <div className="ksb-container grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          <article className="ksb-panel space-y-6 p-6 md:p-10 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
              <div>
                <p className="ksb-eyebrow">
                  {t("content.label")}
                </p>
                <h2 className="ksb-heading-md mt-2 text-ink">
                  {meta.title}
                </h2>
              </div>
              <a
                href={localePath(locale, CLIENT_ROUTES.routesIndex)}
                className="ksb-btn-primary px-5 text-sm"
              >
                {t("content.cta_book_now")}
              </a>
            </div>

            <div
              className="ksb-prose max-w-none"
              dangerouslySetInnerHTML={{
                __html: content,
              }}
            />
          </article>
          <CmsPageSidebar t={t} locale={locale} />
        </div>
      </section>
    </main>
  );
}

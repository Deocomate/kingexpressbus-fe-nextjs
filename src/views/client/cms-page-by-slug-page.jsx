import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getWebProfile, resolveCmsPageContent } from "@/services/client-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { PageHero } from "@/components/client/ui/page-hero";
import { getContactNumbers } from "@/utils/contact-numbers";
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
  const [t, tNav, webProfile] = await Promise.all([
    getTranslations({ locale, namespace: "client.page_view" }),
    getTranslations({ locale, namespace: "client.nav" }),
    getWebProfile(),
  ]);
  const content = resolveCmsPageContent(webProfile, slug);
  if (!content) notFound();

  return (
    <main>
      <PageHero
        title={meta.title}
        breadcrumbs={[
          { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: meta.title },
        ]}
      />
      <section className="ksb-section">
        <div className="ksb-container grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-20">
          <article
            className="ksb-prose"
            // Sanitized server-side by the API (nh3 allowlist).
            dangerouslySetInnerHTML={{ __html: content }}
          />
          <aside>
            <h2 className="ksb-heading-sm mb-3">{t("support_title")}</h2>
            <div className="space-y-1">
              {getContactNumbers(webProfile).map((contact) => (
                <ContactNumberLink
                  key={contact.key}
                  contact={contact}
                  className="flex min-h-[44px] items-center gap-2 hover:underline"
                />
              ))}
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}

import { getTranslations, setRequestLocale } from "next-intl/server";
import { TicketCheck } from "@/components/client/booking/ticket-check";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { buildPageMetadata } from "@/lib/seo";
import { getWebProfile } from "@/services/client-api";
import { CLIENT_ROUTES } from "@/services/client-routes";
import { getContactNumbers } from "@/utils/contact-numbers";

export async function generateMetadata({ params }) {
  const { locale, code } = await params;
  const t = await getTranslations({ locale, namespace: "client.ticket_check" });
  return buildPageMetadata({
    title: t("title"),
    description: t("description"),
    locale,
    path: `${CLIENT_ROUTES.ticketCheck}/${code}`,
    noIndex: true,
  });
}

/** Where the QR code on a ticket leads: is this ticket real, and for which bus. */
export default async function TicketCheckPage({ params }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const [t, profile] = await Promise.all([
    getTranslations("client.ticket_check"),
    getWebProfile().catch(() => ({})),
  ]);
  return (
    <main>
      <section className="ksb-hero">
        <div className="ksb-container py-6 md:py-10">
          <h1 className="ksb-heading-lg">{t("title")}</h1>
          <p className="ksb-time mt-1 break-all text-3xl leading-tight">
            {decodeURIComponent(code)}
          </p>
        </div>
      </section>
      <div className="ksb-container max-w-2xl space-y-8 py-8 md:py-12">
        <TicketCheck code={decodeURIComponent(code)} />
        <section>
          <h2 className="ksb-heading-sm">{t("support")}</h2>
          {getContactNumbers(profile).map((contact) => (
            <ContactNumberLink
              key={contact.key}
              contact={contact}
              className="flex min-h-[44px] items-center gap-2 hover:underline"
            />
          ))}
        </section>
      </div>
    </main>
  );
}

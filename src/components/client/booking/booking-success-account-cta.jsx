"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getMe } from "@/services/client-auth";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";

/**
 * Post-booking CTA: invite guests to create/claim an account with the same email.
 * Hidden when a session already exists.
 */
export function BookingSuccessAccountCta({
  locale,
  email,
  name,
}) {
  const t = useTranslations("client.booking.success");
  const [show, setShow] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMe()
      .then((user) => {
        if (!cancelled) setShow(!user);
      })
      .catch(() => {
        if (!cancelled) setShow(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!show) return null;

  const params = new URLSearchParams();
  params.set(
    "redirect_to",
    localePath(locale, CLIENT_ROUTES.account),
  );
  if (email) params.set("email", email);
  if (name) params.set("name", name);
  const registerHref = `${localePath(locale, CLIENT_ROUTES.register)}?${params.toString()}`;

  return (
    <section className="border-t border-line pt-5">
      <h2 className="ksb-heading-sm">{t("account_cta_title")}</h2>
      <p className="mt-1 text-muted">{t("account_cta_desc")}</p>
      <Link href={registerHref} className="ksb-link mt-3">
        {t("account_cta_button")}
      </Link>
    </section>
  );
}

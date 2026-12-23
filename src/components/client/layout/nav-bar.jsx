"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ChevronDown,
  LogOut,
  Menu,
  Phone,
  UserRound,
  X,
} from "lucide-react";
import {
  ContactNumberLink,
  WhatsAppIcon,
  contactLinkProps,
} from "@/components/client/ui/contact-number";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { AUTH_CHANGED_EVENT, getMe, logout } from "@/services/client-auth";
import {
  CLIENT_ROUTES,
  localePath,
  localizeMenuUrl,
  switchLocaleInPath,
} from "@/services/client-routes";
import { formatMoney } from "@/utils/client-format";
import { cn } from "@/utils/cn";
import { getContactNumbers } from "@/utils/contact-numbers";

const LANGUAGE_FLAGS = {
  vi: "/assets/client/icons/vn-flag.svg",
  en: "/assets/client/icons/en-flag.svg",
};

function initialOf(name) {
  return (name || "?").slice(0, 1).toUpperCase();
}

/** "+84924300366" as people read it: 0924 300 366 at home, +84 924 300 366 abroad. */
function readablePhone(raw, locale) {
  const match = /^(?:\+?84|0)(\d{3})(\d{3})(\d{3})$/.exec(String(raw).replace(/[^\d+]/g, ""));
  if (!match) return raw;
  return `${locale === "vi" ? "0" : "+84 "}${match.slice(1).join(" ")}`;
}

/**
 * Client header: one white bar (logo, menu, hotline, language, account, booking
 * CTA). The current section is a yellow tab that runs into the yellow hero.
 * Below lg the menu moves into a slide-in drawer.
 */
export function NavBar({ locale, brandTitle, brandLogo, hotline, whatsapp, mainMenu }) {
  const t = useTranslations("client.nav");
  const tLayout = useTranslations("client.layout");
  const tRoutes = useTranslations("client.routes.index");
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [openAccordionId, setOpenAccordionId] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const accountMenuRef = useRef(null);
  const mobileTriggerRef = useRef(null);
  const mobileCloseRef = useRef(null);

  useBodyScrollLock(mobileOpen);

  useEffect(() => {
    if (!mobileOpen) return;
    mobileCloseRef.current?.focus();
  }, [mobileOpen]);

  // usePathname (not useSearchParams) so this header stays statically
  // prerenderable; the query string is read from window at click time.
  function switchLocale(nextLocale) {
    const search = typeof window !== "undefined" ? window.location.search : "";
    router.push(switchLocaleInPath(pathname, search, nextLocale));
    setMobileOpen(false);
  }

  useEffect(() => {
    let cancelled = false;
    function refreshAuth() {
      getMe()
        .then((user) => {
          if (!cancelled) setAuthUser(user ?? null);
        })
        .catch(() => {
          if (!cancelled) setAuthUser(null);
        });
    }
    refreshAuth();
    window.addEventListener(AUTH_CHANGED_EVENT, refreshAuth);
    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_CHANGED_EVENT, refreshAuth);
    };
  }, [pathname]);

  useEffect(() => {
    function onKeydown(event) {
      if (event.key !== "Escape") return;
      if (mobileOpen) mobileTriggerRef.current?.focus();
      setMobileOpen(false);
        setAccountOpen(false);
      setOpenDropdownId(null);
    }
    window.addEventListener("keydown", onKeydown);
    return () => window.removeEventListener("keydown", onKeydown);
  }, [mobileOpen]);

  useEffect(() => {
    if (!accountOpen) return;
    function onPointerDown(event) {
      if (!accountMenuRef.current?.contains(event.target)) setAccountOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [accountOpen]);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Session may already be invalid server-side; clear client state anyway.
    }
    setAuthUser(null);
    setAccountOpen(false);
    setMobileOpen(false);
    router.push(localePath(locale, CLIENT_ROUTES.home));
    router.refresh();
  }

  function closeMobile() {
    setMobileOpen(false);
    mobileTriggerRef.current?.focus();
  }

  const languageOptions = ["vi", "en"].map((code) => ({
    code,
    label: t(`languages.${code}`),
    flag: LANGUAGE_FLAGS[code],
  }));
  const currentLanguage =
    languageOptions.find((l) => l.code === locale) ?? languageOptions[0];
  const contactNumbers = getContactNumbers({ hotline, whatsapp });
  const hotlineTel = hotline ? hotline.replace(/[^\d+]/g, "") : "";
  const isCustomer =
    authUser?.role === "customer" || authUser?.role === "admin";
  const customerLinks = isCustomer
    ? [
        {
          label: tLayout("profile"),
          href: localePath(locale, CLIENT_ROUTES.account),
        },
        {
          label: tLayout("my_bookings"),
          href: `${localePath(locale, CLIENT_ROUTES.account)}#history`,
        },
      ]
    : [];
  const bookHref = localePath(locale, CLIENT_ROUTES.routesIndex);
  // CMS titles often carry a tagline ("Brand - slogan"); the bar shows the name only.
  const brandName = brandTitle.split(/\s[-–|]\s/)[0];

  function isMenuItemActive(url) {
    const href = localizeMenuUrl(locale, url);
    if (href === localePath(locale, CLIENT_ROUTES.home))
      return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  function isBranchActive(item) {
    return (
      isMenuItemActive(item.url) ||
      item.children.some((c) => isMenuItemActive(c.url))
    );
  }

  const otherLanguage = languageOptions.find((l) => l.code !== currentLanguage.code);

  return (
    <header className="ksb-header sticky top-0">
      <div className="ksb-container flex h-14 items-center gap-4 lg:h-[4.5rem] lg:gap-6">
        <Link
          href={localePath(locale, CLIENT_ROUTES.home)}
          className="inline-flex min-w-0 shrink-0 items-center gap-2.5"
          aria-label={t("home_aria")}
        >
          <img
            src={brandLogo}
            alt=""
            width={48}
            height={48}
            className="h-10 w-10 object-cover lg:h-12 lg:w-12"
          />
          <span className="whitespace-nowrap font-display text-[1.375rem] font-bold leading-none text-ink lg:hidden xl:inline xl:text-2xl">
            {brandName}
          </span>
        </Link>

        <nav
          className="hidden h-full min-w-0 items-stretch lg:flex"
          aria-label={t("aria_main")}
        >
          {/* The logo already goes home; the drawer keeps the written link. */}
          {mainMenu.filter((item) => item.url !== "/").map((item) =>
            item.children.length === 0 ? (
              <Link
                key={item.id}
                href={localizeMenuUrl(locale, item.url)}
                aria-current={isMenuItemActive(item.url) ? "page" : undefined}
                className={cn(
                  "ksb-nav-link",
                  isMenuItemActive(item.url) && "ksb-nav-link--active",
                )}
              >
                {item.name}
              </Link>
            ) : (
              <div
                key={item.id}
                className="relative shrink-0"
                onPointerEnter={(event) =>
                  event.pointerType === "mouse" && setOpenDropdownId(item.id)
                }
                onPointerLeave={(event) =>
                  event.pointerType === "mouse" && setOpenDropdownId(null)
                }
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setOpenDropdownId(null);
                  }
                }}
              >
                <button
                  type="button"
                  onClick={(event) =>
                    // Hover already opened it for a mouse; a click must not shut it.
                    setOpenDropdownId((current) =>
                      current === item.id && event.detail === 0 ? null : item.id,
                    )
                  }
                  aria-expanded={openDropdownId === item.id}
                  className={cn(
                    "ksb-nav-link",
                    isBranchActive(item) && "ksb-nav-link--active",
                  )}
                >
                  {item.name}
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 transition-transform",
                      openDropdownId === item.id && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>
                {openDropdownId === item.id ? (
                  <div className="ksb-menu-panel absolute left-0 top-full z-header-menu w-[34rem] p-0">
                    <ul className="grid grid-cols-2 p-2">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <Link
                            href={localizeMenuUrl(locale, child.url)}
                            onClick={() => setOpenDropdownId(null)}
                            className={cn(
                              "ksb-menu-item justify-between",
                              isMenuItemActive(child.url) && "bg-brand-100 font-semibold",
                            )}
                          >
                            {child.name}
                            {child.price ? (
                              <span className="ksb-price text-lg">
                                {formatMoney(child.price, locale)}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {item.url && item.url !== "#" ? (
                      <Link
                        href={localizeMenuUrl(locale, item.url)}
                        onClick={() => setOpenDropdownId(null)}
                        className="ksb-menu-item border-t border-line px-5 font-semibold"
                      >
                        {item.count ? t("all_routes", { count: item.count }) : item.name}
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ),
          )}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-0 lg:gap-3">
          {hotline ? (
            <a
              href={`tel:${hotlineTel}`}
              aria-label={`${t("hotline")} ${hotline}`}
              className="inline-flex h-11 min-w-11 items-center justify-center gap-2.5 text-ink hover:text-brand-600"
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
              <span className="hidden text-left xl:block">
                <span className="block text-sm leading-tight text-muted">{t("call_24_7")}</span>
                <span className="block whitespace-nowrap font-display text-xl font-bold leading-tight">
                  {readablePhone(hotline, locale)}
                </span>
              </span>
            </a>
          ) : null}

          {/* From 1420px the contact rail in the page margin covers this. */}
          {contactNumbers
            .filter((contact) => contact.key === "whatsapp")
            .map((contact) => (
              <a
                key={contact.key}
                {...contactLinkProps(contact)}
                aria-label={`${contact.label}: ${contact.number}`}
                title={`${contact.label}: ${contact.number}`}
                className="inline-flex size-11 items-center justify-center text-ink hover:text-brand-600 max-[359px]:hidden min-[1420px]:hidden"
              >
                <WhatsAppIcon className="h-5 w-5" />
              </a>
            ))}

          <button
            type="button"
            onClick={() => switchLocale(otherLanguage.code)}
            lang={otherLanguage.code}
            aria-label={otherLanguage.label}
            title={otherLanguage.label}
            className="hidden h-11 items-center gap-2 font-medium uppercase hover:text-brand-600 lg:inline-flex"
          >
            <Image
              src={otherLanguage.flag}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0 rounded-full object-cover"
            />
            {otherLanguage.code}
          </button>

          {isCustomer && authUser ? (
            <div className="relative hidden lg:block" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label={authUser.name}
                className="inline-flex h-11 items-center gap-1.5"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 font-bold text-ink">
                  {initialOf(authUser.name)}
                </span>
                <ChevronDown
                  className={cn("h-4 w-4 transition-transform", accountOpen && "rotate-180")}
                  aria-hidden="true"
                />
              </button>
              {accountOpen ? (
                <div
                  role="menu"
                  className="ksb-menu-panel absolute right-0 top-full z-header-menu w-60"
                >
                  <div className="border-b border-line px-4 pb-2.5 pt-1">
                    <p className="truncate font-semibold">{authUser.name}</p>
                    <p className="truncate text-sm text-muted">
                      {authUser.email || authUser.phone}
                    </p>
                  </div>
                  {customerLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="ksb-menu-item"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="ksb-menu-item border-t border-line"
                  >
                    {t("logout")}
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              href={localePath(locale, CLIENT_ROUTES.login)}
              className="hidden min-h-11 items-center whitespace-nowrap font-medium hover:text-brand-600 lg:inline-flex"
            >
              {t("login")}
            </Link>
          )}

          <Link href={bookHref} className="ksb-btn-primary hidden px-5 lg:inline-flex">
            {tRoutes("cta_button")}
          </Link>
          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-controls="client-mobile-nav"
            aria-label={t("open_menu")}
            className="-mr-2.5 inline-flex size-11 items-center justify-center text-ink lg:hidden"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-drawer min-h-dvh bg-contrast-900/70 lg:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      ) : null}
      {/* Clip wrapper: the closed drawer sits off-screen right and must not widen the page. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-modal h-dvh overflow-hidden lg:hidden">
        <aside
          id="client-mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label={t("aria_mobile")}
          aria-hidden={!mobileOpen}
          inert={!mobileOpen}
          className={cn(
            "pointer-events-auto absolute right-0 top-0 flex h-dvh w-[88vw] max-w-sm flex-col bg-white transition-transform duration-300",
            mobileOpen ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={brandLogo}
                alt={brandTitle}
                width={40}
                height={40}
                className="h-11 w-11 shrink-0 object-cover"
              />
              <p className="truncate font-display text-xl font-bold text-ink">
                {brandName}
              </p>
            </div>
            <button
              ref={mobileCloseRef}
              type="button"
              onClick={closeMobile}
              aria-label={t("close_menu")}
              className="inline-flex size-11 shrink-0 items-center justify-center text-ink transition-colors hover:bg-panel"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {isCustomer && authUser ? (
              <div className="mb-4 border-b border-line pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-ink">
                    {initialOf(authUser.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">
                      {authUser.name}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {authUser.email || authUser.phone}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid gap-1">
                  {customerLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 min-h-[44px] font-medium hover:underline"
                    >
                      <UserRound
                        className="h-4 w-4 text-muted"
                        aria-hidden="true"
                      />
                      {link.label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 min-h-[44px] text-left font-medium hover:underline"
                  >
                    <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                    {t("logout")}
                  </button>
                </div>
              </div>
            ) : null}

            <nav className="divide-y divide-line border-b border-line" aria-label={t("aria_mobile")}>
              {mainMenu.map((item) =>
                item.children.length === 0 ? (
                  <Link
                    key={item.id}
                    href={localizeMenuUrl(locale, item.url)}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-[52px] items-center border-l-4 px-3 text-lg font-medium transition-colors",
                      isMenuItemActive(item.url)
                        ? "border-brand-500 font-semibold"
                        : "border-transparent hover:bg-panel",
                    )}
                  >
                    {item.name}
                  </Link>
                ) : (
                  <div key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenAccordionId((current) =>
                          current === item.id ? null : item.id,
                        )
                      }
                      aria-expanded={openAccordionId === item.id}
                      className={cn(
                        "flex min-h-[52px] w-full items-center justify-between border-l-4 px-3 text-left text-lg font-medium transition-colors",
                        isBranchActive(item)
                          ? "border-brand-500 font-semibold"
                          : "border-transparent hover:bg-panel",
                      )}
                    >
                      {item.name}
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-ink/40 transition-transform",
                          openAccordionId === item.id && "rotate-180",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {openAccordionId === item.id ? (
                      <div className="pb-3 pl-4">
                        {item.url && item.url !== "#" ? (
                          <Link
                            href={localizeMenuUrl(locale, item.url)}
                            onClick={() => setMobileOpen(false)}
                            className="flex min-h-[44px] items-center px-3 font-semibold hover:bg-panel"
                          >
                            {item.count ? t("all_routes", { count: item.count }) : item.name}
                          </Link>
                        ) : null}
                        {item.children.map((child) => (
                          <Link
                            key={child.id}
                            href={localizeMenuUrl(locale, child.url)}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              "flex min-h-[44px] items-center px-3 text-base",
                              isMenuItemActive(child.url)
                                ? "font-semibold"
                                : "hover:bg-panel",
                            )}
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ),
              )}
            </nav>

            {!isCustomer ? (
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Link
                  href={localePath(locale, CLIENT_ROUTES.login)}
                  onClick={() => setMobileOpen(false)}
                  className="ksb-btn-secondary text-sm"
                >
                  {t("login")}
                </Link>
                <Link
                  href={localePath(locale, CLIENT_ROUTES.register)}
                  onClick={() => setMobileOpen(false)}
                  className="ksb-btn-dark text-sm"
                >
                  {t("register")}
                </Link>
              </div>
            ) : null}

            <div className="mt-6">
              <p className="mb-2 text-sm text-muted">
                {t("language")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {languageOptions.map((language) => (
                  <button
                    key={language.code}
                    type="button"
                    onClick={() => switchLocale(language.code)}
                    aria-pressed={locale === language.code}
                    className={cn(
                      "flex min-h-[44px] items-center justify-center gap-2 rounded-control border text-base font-medium transition-colors",
                      locale === language.code
                        ? "border-ink bg-brand-100"
                        : "border-line-strong hover:bg-panel",
                    )}
                  >
                    <Image
                      src={language.flag}
                      alt=""
                      width={16}
                      height={16}
                      className="h-4 w-4 shrink-0 rounded-full object-cover"
                    />
                    {language.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="ksb-safe-bottom grid gap-2 border-t border-line px-4 pt-3">
            <Link
              href={bookHref}
              onClick={() => setMobileOpen(false)}
              className="ksb-btn-primary w-full text-sm"
            >
              {tRoutes("cta_button")}
            </Link>
            {contactNumbers.map((contact) => (
              <ContactNumberLink
                key={contact.key}
                contact={contact}
                className="ksb-btn-secondary w-full text-sm"
                iconClassName="text-brand-700"
              />
            ))}
          </div>
        </aside>
      </div>
    </header>
  );
}

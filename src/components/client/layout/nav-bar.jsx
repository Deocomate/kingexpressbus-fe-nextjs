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
  Ticket,
  UserRound,
  X,
} from "lucide-react";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { AUTH_CHANGED_EVENT, getMe, logout } from "@/services/client-auth";
import {
  CLIENT_ROUTES,
  localePath,
  localizeMenuUrl,
  switchLocaleInPath,
} from "@/services/client-routes";
import { cn } from "@/utils/cn";
import { getContactNumbers } from "@/utils/contact-numbers";

const LANGUAGE_FLAGS = {
  vi: "/assets/client/icons/vn-flag.svg",
  en: "/assets/client/icons/en-flag.svg",
};

function initialOf(name) {
  return (name || "?").slice(0, 1).toUpperCase();
}

/**
 * Client header: navy utility strip (hotline / WhatsApp, language, account) above a
 * white main bar (logo, menu, booking CTA) and a slide-in mobile drawer.
 */
export function NavBar({ locale, brandTitle, brandLogo, hotline, whatsapp, mainMenu }) {
  const t = useTranslations("client.nav");
  const tLayout = useTranslations("client.layout");
  const tRoutes = useTranslations("client.routes.index");
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [openAccordionId, setOpenAccordionId] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const languageMenuRef = useRef(null);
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
    setLanguageOpen(false);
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
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function onKeydown(event) {
      if (event.key !== "Escape") return;
      if (mobileOpen) mobileTriggerRef.current?.focus();
      setMobileOpen(false);
      setLanguageOpen(false);
      setAccountOpen(false);
      setOpenDropdownId(null);
    }
    window.addEventListener("keydown", onKeydown);
    return () => window.removeEventListener("keydown", onKeydown);
  }, [mobileOpen]);

  useEffect(() => {
    if (!languageOpen && !accountOpen) return;
    function onPointerDown(event) {
      if (languageOpen && !languageMenuRef.current?.contains(event.target)) {
        setLanguageOpen(false);
      }
      if (accountOpen && !accountMenuRef.current?.contains(event.target)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [languageOpen, accountOpen]);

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

  return (
    <header
      className={cn(
        "ksb-header sticky top-0 bg-white/95 backdrop-blur",
        scrolled ? "ksb-header--scrolled" : "border-b border-line",
      )}
    >
      {/* Utility strip */}
      <div className="ksb-header-top hidden lg:block">
        <div className="ksb-container flex h-9 items-center justify-between gap-4">
          <p className="truncate text-xs text-white/60">{brandTitle}</p>
          <div className="flex items-center gap-4">
            {contactNumbers.map((contact) => (
              <ContactNumberLink
                key={contact.key}
                contact={contact}
                className="ksb-header-utility inline-flex items-center gap-1.5"
                iconClassName="h-3.5 w-3.5 text-brand-400"
                numberClassName="text-white"
              />
            ))}
            <span className="h-3 w-px bg-white/20" aria-hidden="true" />
            <div className="relative" ref={languageMenuRef}>
              <button
                type="button"
                onClick={() => setLanguageOpen((v) => !v)}
                aria-expanded={languageOpen}
                aria-haspopup="listbox"
                className="ksb-header-utility inline-flex h-7 items-center gap-1.5"
              >
                <Image
                  src={currentLanguage.flag}
                  alt=""
                  width={16}
                  height={16}
                  className="h-4 w-4 shrink-0 rounded-full object-cover"
                />
                <span className="uppercase">{currentLanguage.code}</span>
                <ChevronDown
                  className={cn(
                    "h-3 w-3 transition-transform",
                    languageOpen && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>
              {languageOpen ? (
                <div
                  role="listbox"
                  className="absolute right-0 top-full z-header-menu w-40 pt-2"
                >
                  <div className="ksb-menu-panel">
                    {languageOptions.map((language) => (
                      <button
                        key={language.code}
                        type="button"
                        onClick={() => switchLocale(language.code)}
                        role="option"
                        aria-selected={locale === language.code}
                        className={cn(
                          "ksb-menu-item",
                          locale === language.code &&
                            "bg-brand-50 font-semibold text-ink",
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
              ) : null}
            </div>
            <span className="h-3 w-px bg-white/20" aria-hidden="true" />
            {isCustomer && authUser ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="ksb-header-utility inline-flex h-7 max-w-[11rem] items-center gap-2"
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-ink">
                    {initialOf(authUser.name)}
                  </span>
                  <span className="truncate">{authUser.name}</span>
                  <ChevronDown
                    className={cn(
                      "h-3 w-3 shrink-0 transition-transform",
                      accountOpen && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>
                {accountOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-header-menu w-60 pt-2"
                  >
                    <div className="ksb-menu-panel">
                      <div className="mb-1 rounded-lg bg-panel px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-ink">
                          {authUser.name}
                        </p>
                        <p className="truncate text-xs text-muted">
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
                      <div className="mt-1 border-t border-line pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="ksb-menu-item font-semibold"
                        >
                          <LogOut
                            className="h-4 w-4 text-muted"
                            aria-hidden="true"
                          />
                          {t("logout")}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  href={localePath(locale, CLIENT_ROUTES.login)}
                  className="ksb-header-utility"
                >
                  {t("login")}
                </Link>
                <Link
                  href={localePath(locale, CLIENT_ROUTES.register)}
                  className="ksb-btn-primary-sm h-6"
                >
                  {t("register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="ksb-container">
        <div className="flex h-16 items-center gap-4 lg:h-[4.5rem]">
          <Link
            href={localePath(locale, CLIENT_ROUTES.home)}
            className="inline-flex shrink-0 items-center gap-2.5"
            aria-label={t("home_aria")}
          >
            <img
              src={brandLogo}
              alt={brandTitle}
              width={44}
              height={44}
              className="h-10 w-10 rounded-xl object-cover ring-1 ring-line lg:h-11 lg:w-11"
            />
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="max-w-[14rem] truncate text-base font-extrabold tracking-tight text-ink">
                {brandName}
              </span>
            </span>
          </Link>

          <nav
            className="hidden min-w-0 flex-1 items-center justify-center gap-1 xl:flex"
            aria-label={t("aria_main")}
          >
            {mainMenu.map((item) =>
              item.children.length === 0 ? (
                <Link
                  key={item.id}
                  href={localizeMenuUrl(locale, item.url)}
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
                  onMouseEnter={() => setOpenDropdownId(item.id)}
                  onMouseLeave={() =>
                    setOpenDropdownId((current) =>
                      current === item.id ? null : current,
                    )
                  }
                >
                  <Link
                    href={localizeMenuUrl(locale, item.url)}
                    aria-expanded={openDropdownId === item.id}
                    aria-haspopup="menu"
                    className={cn(
                      "ksb-nav-link inline-flex items-center gap-1",
                      isBranchActive(item) && "ksb-nav-link--active",
                    )}
                  >
                    {item.name}
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 text-ink/40 transition-transform",
                        openDropdownId === item.id && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </Link>
                  {openDropdownId === item.id ? (
                    <div
                      role="menu"
                      className="absolute left-0 top-full z-header-menu w-60 pt-2"
                    >
                      <div className="ksb-menu-panel">
                        {item.children.map((child) => (
                          <Link
                            key={child.id}
                            href={localizeMenuUrl(locale, child.url)}
                            role="menuitem"
                            className={cn(
                              "ksb-menu-item",
                              isMenuItemActive(child.url) &&
                                "bg-brand-50 font-semibold text-ink",
                            )}
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ),
            )}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {hotline ? (
              <a
                href={`tel:${hotlineTel}`}
                aria-label={`${t("hotline")} ${hotline}`}
                className="inline-flex size-11 items-center justify-center rounded-full border border-line text-ink transition hover:bg-panel lg:hidden"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
            <Link
              href={bookHref}
              className="ksb-btn-primary hidden rounded-full px-5 text-sm sm:inline-flex"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">{tRoutes("cta_button")}</span>
              <span className="md:hidden">{t("search_bus")}</span>
            </Link>
            <button
              ref={mobileTriggerRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-controls="client-mobile-nav"
              aria-label={t("open_menu")}
              className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:bg-panel xl:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-drawer min-h-dvh bg-contrast-900/60 backdrop-blur-sm xl:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      ) : null}
      {/* Clip wrapper: the closed drawer sits off-screen right and must not widen the page. Explicit h-dvh because the blurred header is the containing block for fixed children. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-modal h-dvh overflow-hidden xl:hidden">
        <aside
          id="client-mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label={t("aria_mobile")}
          aria-hidden={!mobileOpen}
          inert={!mobileOpen}
          className={cn(
            "pointer-events-auto absolute right-0 top-0 flex h-dvh w-[88vw] max-w-sm flex-col bg-white shadow-lift transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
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
                className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-line"
              />
              <p className="truncate text-sm font-extrabold text-ink">
                {brandName}
              </p>
            </div>
            <button
              ref={mobileCloseRef}
              type="button"
              onClick={closeMobile}
              aria-label={t("close_menu")}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-panel text-ink transition hover:bg-line"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {isCustomer && authUser ? (
              <div className="mb-4 rounded-panel bg-panel p-3">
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
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-ink/80 hover:bg-white hover:text-ink"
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
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-semibold text-ink/80 hover:bg-white hover:text-ink"
                  >
                    <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                    {t("logout")}
                  </button>
                </div>
              </div>
            ) : null}

            <nav className="space-y-1" aria-label={t("aria_mobile")}>
              {mainMenu.map((item) =>
                item.children.length === 0 ? (
                  <Link
                    key={item.id}
                    href={localizeMenuUrl(locale, item.url)}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center rounded-xl px-3.5 py-3 text-[15px] font-semibold transition-colors",
                      isMenuItemActive(item.url)
                        ? "bg-brand-100 text-ink"
                        : "text-ink/80 hover:bg-panel hover:text-ink",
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
                        "flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-[15px] font-semibold transition-colors",
                        isBranchActive(item)
                          ? "bg-brand-100 text-ink"
                          : "text-ink/80 hover:bg-panel hover:text-ink",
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
                      <div className="ml-3 mt-1 space-y-0.5 border-l-2 border-line pl-3">
                        {item.children.map((child) => (
                          <Link
                            key={child.id}
                            href={localizeMenuUrl(locale, child.url)}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              "block rounded-lg px-3 py-2.5 text-sm",
                              isMenuItemActive(child.url)
                                ? "bg-brand-50 font-semibold text-ink"
                                : "text-ink/75 hover:bg-panel hover:text-ink",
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
              <p className="mb-2 px-1 text-xs font-bold uppercase tracking-[0.12em] text-muted">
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
                      "flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors",
                      locale === language.code
                        ? "border-ink bg-ink text-white"
                        : "border-line text-ink/75 hover:bg-panel hover:text-ink",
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
              <Ticket className="h-4 w-4" aria-hidden="true" />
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

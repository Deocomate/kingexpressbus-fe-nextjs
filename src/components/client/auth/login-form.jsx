"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/components/client/auth/auth-shell";
import { Field } from "@/components/client/forms/field";
import { TextInput } from "@/components/client/forms/text-input";
import { ApiError } from "@/services/api-base";
import { login, isSafeRedirectPath } from "@/services/client-auth";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";

/**
 * Login form — self-contained client component.
 */
export function LoginForm({ locale, redirectTo, initialEmail = "" }) {
  const t = useTranslations("client.auth.login");
  const tValidation = useTranslations("client.auth.validation");
  const tFlash = useTranslations("client.auth.flash");
  const router = useRouter();
  const [loginValue, setLoginValue] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const target = isSafeRedirectPath(redirectTo)
    ? redirectTo
    : localePath(locale, CLIENT_ROUTES.account);
  const registerHref = `${localePath(locale, CLIENT_ROUTES.register)}?redirect_to=${encodeURIComponent(target)}${
    initialEmail ? `&email=${encodeURIComponent(initialEmail)}` : ""
  }`;
  function validate() {
    const next = {};
    if (!loginValue.trim()) next.login = tValidation("login_required");
    if (!password) next.password = tValidation("password_required");
    return next;
  }
  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await login({
        email: loginValue.trim(),
        password,
      });
      router.push(target);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        const detail = String(err.body?.detail ?? "").toLowerCase();
        if (detail.includes("admin login")) {
          router.push(ADMIN_ROUTES.login);
          return;
        }
        if (detail.includes("not verified")) {
          const params = new URLSearchParams({
            redirect_to: target,
            email: loginValue.trim(),
            verify: "1",
          });
          router.push(
            `${localePath(locale, CLIENT_ROUTES.register)}?${params.toString()}`,
          );
          return;
        }
      }
      setErrors({
        login: tFlash("login_invalid"),
      });
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <AuthShell title={t("form_title")}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field
          label={t("login_label")}
          htmlFor="login"
          error={errors.login}
        >
          <TextInput
            id="login"
            name="login"
            type="text"
            value={loginValue}
            onChange={(e) => setLoginValue(e.target.value)}
            error={errors.login}
            placeholder="example@gmail.com"
            autoComplete="username"
            autoFocus={!initialEmail}
          />
        </Field>
        <Field
          label={t("password_label")}
          htmlFor="password"
          error={errors.password}
        >
          <TextInput
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            autoComplete="current-password"
            autoFocus={Boolean(initialEmail)}
          />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              name="remember"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-5 w-5 accent-brand-700"
            />
            {t("remember")}
          </label>
          <Link
            href={localePath(locale, CLIENT_ROUTES.forgotPassword)}
            className="ksb-link"
          >
            {t("forgot_password_link")}
          </Link>
        </div>
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="ksb-btn-primary w-full disabled:opacity-60"
        >
          {submitting ? t("submitting") : t("submit")}
        </button>
      </form>
      <p className="mt-6">
        {t("no_account")}{" "}
        <Link href={registerHref} className="ksb-link">
          {t("register_now")}
        </Link>
      </p>
    </AuthShell>
  );
}

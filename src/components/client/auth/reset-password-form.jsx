"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/components/client/auth/auth-shell";
import { Field } from "@/components/client/forms/field";
import { TextInput } from "@/components/client/forms/text-input";
import { ApiError } from "@/services/api-base";
import { resetPassword } from "@/services/client-auth";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";

/** Reset-password form. */
export function ResetPasswordForm({ locale, token, initialEmail = "" }) {
  const t = useTranslations("client.auth.reset_password");
  const tValidation = useTranslations("client.auth.validation");
  const tPassword = useTranslations("client.auth.password");
  const tCommon = useTranslations("client.auth.common");
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  function validate() {
    const next = {};
    if (!email.trim()) next.email = tValidation("email_required");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      next.email = tValidation("email_invalid");
    if (!password) next.password = tValidation("password_required");
    else if (password.length < 8)
      next.password = tValidation("password_min_register");
    else if (password !== passwordConfirmation)
      next.password = tValidation("password_confirmed");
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
      await resetPassword({
        email: email.trim(),
        token,
        password,
      });
      router.push(localePath(locale, CLIENT_ROUTES.login));
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors({
          email: tPassword("reset_invalid_link"),
        });
      } else {
        setErrors({
          email: tPassword("reset_invalid_link"),
        });
      }
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <AuthShell title={t("title")} subtitle={t("subtitle")}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field
          label={t("email_label")}
          htmlFor="email"
          error={errors.email}
        >
          <TextInput
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            placeholder="email@example.com"
            autoComplete="email"
            autoFocus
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
            autoComplete="new-password"
          />
        </Field>
        <Field
          label={t("password_confirmation_label")}
          htmlFor="password_confirmation"
        >
          <TextInput
            id="password_confirmation"
            name="password_confirmation"
            type="password"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            autoComplete="new-password"
          />
        </Field>
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="ksb-btn-primary w-full disabled:opacity-60"
        >
          {t("submit")}
        </button>
      </form>
      <p className="mt-6">
        <Link href={localePath(locale, CLIENT_ROUTES.login)} className="ksb-link">
          {tCommon("back_to_login")}
        </Link>
      </p>
    </AuthShell>
  );
}

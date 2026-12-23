"use client";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/components/client/auth/auth-shell";
import { Field } from "@/components/client/forms/field";
import { TextInput } from "@/components/client/forms/text-input";
import { ApiError } from "@/services/api-base";
import { forgotPassword } from "@/services/client-auth";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";

/** Forgot-password form. */
export function ForgotPasswordForm({ locale }) {
  const t = useTranslations("client.auth.forgot_password");
  const tValidation = useTranslations("client.auth.validation");
  const tPassword = useTranslations("client.auth.password");
  const tCommon = useTranslations("client.auth.common");
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim()) {
      setError(tValidation("email_required"));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await forgotPassword({
        email: email.trim(),
      });
    } catch (err) {
      // Anti-enumeration: backend always returns 200 regardless of whether the
      // email exists. Only a hard network/server error should hit this path.
      if (!(err instanceof ApiError)) {
        setError(tValidation("email_invalid"));
        setSubmitting(false);
        return;
      }
    }
    setSent(true);
    setSubmitting(false);
  }
  return (
    <AuthShell title={t("title")} subtitle={t("subtitle")}>
      {sent ? (
        <p className="ksb-note" role="status">
          {tPassword("reset_link_sent")}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
        <Field
          label={t("email_label")}
          htmlFor="email"
          error={error}
        >
          <TextInput
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            placeholder="email@example.com"
            autoComplete="email"
            autoFocus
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
      )}
      <p className="mt-6">
        <Link href={localePath(locale, CLIENT_ROUTES.login)} className="ksb-link">
          {tCommon("back_to_login")}
        </Link>
      </p>
    </AuthShell>
  );
}

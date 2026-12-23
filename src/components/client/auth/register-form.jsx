"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/components/client/auth/auth-shell";
import { Field } from "@/components/client/forms/field";
import { TextInput } from "@/components/client/forms/text-input";
import { ApiError } from "@/services/api-base";
import {
  register,
  verifyEmail,
  resendVerification,
  isSafeRedirectPath,
} from "@/services/client-auth";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";

/** Register form with 6-digit email verification step. */
const CODE_LENGTH = 6;
const emptyCode = () => Array(CODE_LENGTH).fill("");
export function RegisterForm({
  locale,
  redirectTo,
  initialEmail = "",
  initialName = "",
  startOnVerify = false,
}) {
  const t = useTranslations("client.auth.register");
  const tVerify = useTranslations("client.auth.verify");
  const tValidation = useTranslations("client.auth.validation");
  const router = useRouter();
  const [step, setStep] = useState(
    startOnVerify && initialEmail ? "verify" : "register",
  );
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [codeDigits, setCodeDigits] = useState(emptyCode);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNote, setResendNote] = useState("");
  const codeRefs = useRef([]);
  const didAutoResend = useRef(false);
  const target = isSafeRedirectPath(redirectTo)
    ? redirectTo
    : localePath(locale, CLIENT_ROUTES.account);
  const loginHref = `${localePath(locale, CLIENT_ROUTES.login)}?redirect_to=${encodeURIComponent(target)}${
    email ? `&email=${encodeURIComponent(email)}` : ""
  }`;

  useEffect(() => {
    if (!startOnVerify || !initialEmail || didAutoResend.current) return;
    didAutoResend.current = true;
    resendVerification({ email: initialEmail.trim() })
      .then(() => setResendNote(tVerify("resend_sent")))
      .catch(() => setResendNote(tVerify("resend_sent")));
  }, [startOnVerify, initialEmail, tVerify]);

  function validateRegister() {
    const next = {};
    if (!name.trim()) next.name = tValidation("name_required");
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

  async function handleRegister(e) {
    e.preventDefault();
    const validationErrors = validateRegister();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });
      setStep("verify");
      setCodeDigits(emptyCode());
      setResendNote("");
    } catch (err) {
      if (err instanceof ApiError) {
        const body = err.body;
        const detail = (body?.detail ?? "").toLowerCase();
        if (detail.includes("phone")) {
          setErrors({ phone: tValidation("phone_unique") });
        } else {
          setErrors({ email: tValidation("email_unique") });
        }
      } else {
        setErrors({ email: tValidation("email_unique") });
      }
    } finally {
      setSubmitting(false);
    }
  }

  function setDigitAt(index, value) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...codeDigits];
    next[index] = digit;
    setCodeDigits(next);
    if (digit && index < CODE_LENGTH - 1) {
      codeRefs.current[index + 1]?.focus();
    }
  }

  function onDigitKeyDown(index, event) {
    if (event.key === "Backspace" && !codeDigits[index] && index > 0) {
      codeRefs.current[index - 1]?.focus();
    }
  }

  function onDigitPaste(event) {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);
    if (!pasted) return;
    const next = emptyCode();
    for (let i = 0; i < pasted.length; i += 1) next[i] = pasted[i];
    setCodeDigits(next);
    codeRefs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  }

  async function handleVerify(e) {
    e.preventDefault();
    const code = codeDigits.join("");
    if (code.length !== CODE_LENGTH || !/^\d+$/.test(code)) {
      setErrors({ code: tVerify("code_invalid") });
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await verifyEmail({ email: email.trim(), code });
      router.push(target);
      router.refresh();
    } catch {
      setErrors({ code: tVerify("code_invalid") });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setResending(true);
    setResendNote("");
    setErrors((prev) => ({ ...prev, code: undefined }));
    try {
      await resendVerification({ email: email.trim() });
      setResendNote(tVerify("resend_sent"));
    } catch {
      setResendNote(tVerify("resend_sent"));
    } finally {
      setResending(false);
    }
  }

  if (step === "verify") {
    return (
      <AuthShell
        title={tVerify("title")}
        subtitle={tVerify("subtitle", { email: email.trim() })}
      >
        <form onSubmit={handleVerify} className="space-y-6">
          <fieldset>
            <legend className="mb-2 font-medium">{tVerify("code_label")}</legend>
            <div className="flex gap-2">
              {codeDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    codeRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  value={digit}
                  onChange={(e) => setDigitAt(index, e.target.value)}
                  onKeyDown={(e) => onDigitKeyDown(index, e)}
                  onPaste={onDigitPaste}
                  className="ksb-form-control ksb-time h-14 w-full min-w-0 max-w-14 px-0 text-center text-3xl"
                  aria-label={tVerify("digit_aria", { n: index + 1 })}
                  autoFocus={index === 0}
                />
              ))}
            </div>
            {errors.code ? (
              <p className="mt-2 text-sm font-medium text-danger" role="alert">
                {errors.code}
              </p>
            ) : null}
          </fieldset>
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="ksb-btn-primary w-full disabled:opacity-60"
        >
          {submitting ? tVerify("submitting") : tVerify("submit")}
        </button>
        </form>
        <p className="mt-6">
          {tVerify("resend_prompt")}{" "}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="ksb-link disabled:opacity-60"
          >
            {resending ? tVerify("resending") : tVerify("resend")}
          </button>
        </p>
        {resendNote ? (
          <p className="mt-2 text-success" role="status">
            {resendNote}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => {
            setStep("register");
            setErrors({});
          }}
          className="mt-4 min-h-[44px] text-muted hover:text-ink"
        >
          {tVerify("back")}
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("form_title")} subtitle={t("form_subtitle")}>
      <form onSubmit={handleRegister} className="space-y-5">
        <Field
          label={t("name_label")}
          htmlFor="name"
          error={errors.name}
        >
          <TextInput
            id="name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            placeholder="Nguyễn Văn A"
            autoComplete="name"
            autoFocus={!initialName}
          />
        </Field>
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
          />
        </Field>
        <Field
          label={t("phone_label")}
          htmlFor="phone"
          error={errors.phone}
        >
          <TextInput
            id="phone"
            name="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
            placeholder="0912 345 678"
            autoComplete="tel"
          />
        </Field>
        <Field
          label={t("password_label")}
          htmlFor="password"
          error={errors.password}
          hint={t("password_hint")}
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
          {submitting ? t("submitting") : t("submit")}
        </button>
      </form>
      <p className="mt-6">
        {t("has_account")}{" "}
        <Link href={loginHref} className="ksb-link">
          {t("login_now")}
        </Link>
      </p>
    </AuthShell>
  );
}

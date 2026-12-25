"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/services/api-base";
import { isSamePhone, secondWhatsapp, telHref, whatsappHref } from "@/utils/contact-numbers";

// Ways for guests without a Vietnamese bank account to pay our VietQR code.
// Keep in sync with the emails: kingexpressbus-be-fastapi
// app/templates/email/partials/qr_domestic_note.html
// Only list apps whose own site says they pay ordinary VietQR bank codes:
// Alipay / WeChat Pay / GLN are for VIETQRGlobal merchant codes, not ours.
const OPTIONS = [
  {
    title: "Ask your hotel receptionist or a Vietnamese friend",
    titleVi: "Nhờ lễ tân hoặc bạn bè người Việt",
    body: "No app needed. They scan the code with any Vietnamese banking app and you pay them back.",
  },
  {
    title: "Moreta Pay",
    titleVi: "ứng dụng cho du khách",
    body: "Traveller wallet for iPhone and Android. Add money by card, Apple Pay, Google Pay or bank transfer. Passport check required.",
    url: "https://moretapay.com/supported-countries/vietnam",
    linkLabel: "How it works",
  },
  {
    title: "PayMoji",
    titleVi: "ứng dụng cho du khách",
    body: "Traveller wallet for iPhone and Android. Add money by card or Apple Pay.",
    url: "https://www.paymoji.app",
    linkLabel: "Get the app",
  },
  {
    title: "International transfer (Wise, Monzo)",
    titleVi: "chuyển khoản quốc tế",
    body: "Send VND to the account number on this page, with the transfer content as the reference if there is a field for it. It can take 1 working day or more, so contact us before you use this option.",
  },
  {
    title: "Pay at our office",
    titleVi: "thanh toán tại nhà xe",
    body: "Contact us before the payment deadline to ask if this is possible.",
  },
];

function contactLinks(profile) {
  if (!profile) return [];
  const { whatsapp } = profile;
  const phone = profile.hotline || profile.phone;
  // Two different numbers: spell both out so guests don't mix them up.
  const separate = whatsapp && phone && !isSamePhone(whatsapp, phone);
  const second = secondWhatsapp(profile);
  return [
    whatsapp && {
      label: separate ? `WhatsApp: ${whatsapp}` : "WhatsApp",
      href: whatsappHref(whatsapp),
    },
    second && { label: `${second.label}: ${second.number}`, href: second.href },
    profile.zalo_url && { label: "Zalo", href: profile.zalo_url },
    phone && {
      label: separate ? `Hotline: ${phone}` : phone,
      href: telHref(phone),
    },
  ].filter(Boolean);
}

const LINK = "font-semibold underline decoration-brand-500 decoration-2 underline-offset-4";

export function ForeignPaymentOptions({ code }) {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/public/web-profile")
      .then((result) => {
        if (!cancelled) setProfile(result);
      })
      .catch(() => {
        // Contacts are a bonus: the options stay useful without them.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const contacts = contactLinks(profile);
  return (
    <details className="mt-4 border-y border-line">
      <summary className="cursor-pointer py-3 hover:bg-brand-50">
        <span className="font-semibold" lang="en">
          No Vietnamese bank account? See how to pay
        </span>
        <span className="mt-0.5 block text-muted">
          Không có tài khoản ngân hàng Việt Nam? Xem cách thanh toán
        </span>
      </summary>
      <div className="pb-5" lang="en">
        <ol className="list-decimal space-y-3 pl-5">
          {OPTIONS.map((option) => (
            <li key={option.title}>
              <span className="font-semibold">{option.title}</span>{" "}
              <span className="text-muted" lang="vi">
                / {option.titleVi}
              </span>
              <span className="block">
                {option.body}{" "}
                {option.url ? (
                  <a
                    href={option.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={LINK}
                  >
                    {option.linkLabel}
                  </a>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4">
          <strong>After paying</strong> with options 2 to 4, send us the receipt
          with your booking code <strong className="break-all">#{code}</strong>.
          The transfer content may not reach us, so this page may not update by
          itself. Always check that the VND amount is exact.
        </p>
        {contacts.length > 0 ? (
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <span>Contact us:</span>
            {contacts.map((contact) => (
              <a key={contact.label} href={contact.href} className={LINK}>
                {contact.label}
              </a>
            ))}
          </p>
        ) : null}
        <p className="mt-2 text-muted" lang="vi">
          Nếu thanh toán theo cách 2 đến 4, vui lòng gửi biên lai kèm mã đặt chỗ
          cho nhà xe, vì nội dung chuyển khoản có thể không được giữ nguyên.
        </p>
        <p className="mt-3 text-sm text-muted">
          Alipay, WeChat Pay and Korean GLN apps are made for VIETQRGlobal shop
          codes and may not read this one. Apple Pay and Google Pay cannot scan
          it directly. The apps above are independent services, not affiliated
          with us. Their fees, limits and eligibility rules apply.
        </p>
      </div>
    </details>
  );
}

import { useTranslations } from "next-intl";
import { formatMoney } from "@/utils/client-format";

/** Price lines. Rows that say nothing (no surcharge, no fee) are left out. */
export function PriceSummary({
  baseUnitPrice,
  globalSurchargeUnit,
  routeSurchargeUnit,
  finalUnitPrice,
  surchargeSnapshot,
  quantity,
  totalPrice,
  locale,
}) {
  const t = useTranslations("client.booking.create");
  const money = (value) =>
    value > 0 ? formatMoney(value, locale) : t("summary_contact_price");
  const hasSurcharge = globalSurchargeUnit > 0 || routeSurchargeUnit > 0;
  return (
    <>
      <dl className="ksb-facts">
        {hasSurcharge ? (
          <div>
            <dt>{t("summary_base_price")}</dt>
            <dd>{money(baseUnitPrice)}</dd>
          </div>
        ) : null}
        {globalSurchargeUnit > 0 ? (
          <div>
            <dt>{t("summary_global_surcharge")}</dt>
            <dd>+{formatMoney(globalSurchargeUnit, locale)}</dd>
          </div>
        ) : null}
        {routeSurchargeUnit > 0 ? (
          <div>
            <dt>{t("summary_route_surcharge")}</dt>
            <dd>+{formatMoney(routeSurchargeUnit, locale)}</dd>
          </div>
        ) : null}
        <div>
          <dt>{t("summary_price_per_ticket")}</dt>
          <dd>
            {money(finalUnitPrice)} × {quantity}
          </dd>
        </div>
      </dl>
      {surchargeSnapshot ? (
        <p className="ksb-note mt-3 text-sm">{surchargeSnapshot}</p>
      ) : null}
      <p className="mt-4 flex items-baseline justify-between gap-4">
        <span className="font-semibold">{t("summary_total")}</span>
        <span className="ksb-price text-4xl leading-none">
          {formatMoney(totalPrice, locale)}
        </span>
      </p>
    </>
  );
}

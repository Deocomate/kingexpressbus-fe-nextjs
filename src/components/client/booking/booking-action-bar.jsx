import { ChevronUp, Loader2, ArrowRight } from "lucide-react";

export function BookingActionBar({
  totalDisplay,
  totalLabel = "Tổng tiền tạm tính",
  viewDetailsLabel = "Xem chi tiết giá",
  submitLabel = "Tiếp tục",
  formId,
  onOpenDetails,
  disabled = false,
  submitting = false,
  className = "",
}) {
  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-action-bar border-t border-line bg-surface shadow-card ksb-safe-bottom xl:hidden ${className}`}
    >
      <div className="ksb-container flex items-center justify-between gap-3 py-3">
        {onOpenDetails ? (
          <button
            type="button"
            className="text-left"
            onClick={onOpenDetails}
          >
            <span className="block text-[11px] text-muted">{totalLabel}</span>
            <span className="ksb-price block text-xl font-bold text-brand-600">
              {totalDisplay}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600">
              <ChevronUp className="size-3" />
              {viewDetailsLabel}
            </span>
          </button>
        ) : (
          <div>
            <span className="block text-[11px] text-muted">{totalLabel}</span>
            <span className="ksb-price block text-xl font-bold text-brand-600">
              {totalDisplay}
            </span>
          </div>
        )}
        <button
          type="submit"
          form={formId}
          disabled={disabled || submitting}
          className="ksb-btn-primary max-w-[200px] flex-1 px-6 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{submitLabel}</span>
          {submitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

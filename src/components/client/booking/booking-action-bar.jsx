import { ChevronUp, Loader2 } from "lucide-react";

/** Total and submit, fixed to the bottom below xl. */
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
  const price = (
    <span className="ksb-price block text-3xl leading-none">{totalDisplay}</span>
  );
  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-action-bar border-t-2 border-ink bg-surface ksb-safe-bottom xl:hidden ${className}`}
    >
      <div className="ksb-container flex items-center justify-between gap-4 pt-3">
        {onOpenDetails ? (
          <button
            type="button"
            className="text-left"
            onClick={onOpenDetails}
            aria-label={`${totalLabel}: ${totalDisplay}. ${viewDetailsLabel}`}
          >
            <span className="flex items-center gap-1 text-sm text-muted">
              {viewDetailsLabel}
              <ChevronUp className="size-4" aria-hidden="true" />
            </span>
            {price}
          </button>
        ) : (
          <div>
            <span className="block text-sm text-muted">{totalLabel}</span>
            {price}
          </div>
        )}
        <button
          type="submit"
          form={formId}
          disabled={disabled || submitting}
          className="ksb-btn-primary max-w-[15rem] flex-1 px-4"
        >
          <span>{submitLabel}</span>
          {submitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
        </button>
      </div>
    </div>
  );
}

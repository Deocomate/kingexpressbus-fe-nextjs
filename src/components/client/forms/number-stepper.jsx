"use client";
import { Minus, Plus } from "lucide-react";

/**
 * Accessible number stepper with 44x44px touch targets and bounded clamping.
 */
export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  label,
  decreaseLabel = "Giảm",
  increaseLabel = "Tăng",
  unitLabel,
  disabled = false,
  className = "",
}) {
  const currentVal = Number(value) || 0;
  const canDecrease = !disabled && currentVal > min;
  const canIncrease = !disabled && currentVal < max;

  function handleDecrease() {
    if (canDecrease) {
      onChange(Math.max(min, currentVal - step));
    }
  }

  function handleIncrease() {
    if (canIncrease) {
      onChange(Math.min(max, currentVal + step));
    }
  }

  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      {label && (
        <span className="font-medium text-ink">{label}</span>
      )}
      <div className="inline-flex shrink-0 items-center rounded-control border border-line-strong bg-surface">
        <button
          type="button"
          onClick={handleDecrease}
          disabled={!canDecrease}
          aria-label={decreaseLabel}
          className="inline-flex size-12 items-center justify-center text-ink hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="size-4" />
        </button>
        <span className="ksb-time min-w-9 text-center text-2xl">
          <span key={currentVal} className="ksb-pop">
            {currentVal}
          </span>
          {unitLabel ? ` ${unitLabel}` : ""}
        </span>
        <button
          type="button"
          onClick={handleIncrease}
          disabled={!canIncrease}
          aria-label={increaseLabel}
          className="inline-flex size-12 items-center justify-center text-ink hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

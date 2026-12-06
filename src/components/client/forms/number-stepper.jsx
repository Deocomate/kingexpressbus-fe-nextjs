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
        <span className="text-sm font-medium text-ink">{label}</span>
      )}
      <div className="inline-flex items-center rounded-panel border border-line bg-surface p-1">
        <button
          type="button"
          onClick={handleDecrease}
          disabled={!canDecrease}
          aria-label={decreaseLabel}
          className="inline-flex size-11 items-center justify-center rounded-lg text-ink hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="size-4" />
        </button>
        <span className="min-w-10 text-center text-sm font-bold text-ink">
          {currentVal}
          {unitLabel ? ` ${unitLabel}` : ""}
        </span>
        <button
          type="button"
          onClick={handleIncrease}
          disabled={!canIncrease}
          aria-label={increaseLabel}
          className="inline-flex size-11 items-center justify-center rounded-lg text-ink hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

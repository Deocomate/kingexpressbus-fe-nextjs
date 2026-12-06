import { forwardRef } from "react";

export const TextareaInput = forwardRef(function TextareaInput(
  {
    className = "",
    error,
    id,
    disabled,
    rows = 3,
    ...props
  },
  ref
) {
  const errorId = id && error ? `${id}-error` : undefined;

  return (
    <textarea
      ref={ref}
      id={id}
      rows={rows}
      disabled={disabled}
      aria-invalid={error ? "true" : undefined}
      aria-describedby={errorId}
      className={`ksb-form-control min-h-[96px] w-full p-3 text-sm ${
        error ? "border-rose-500 focus-visible:ring-rose-500" : ""
      } ${className}`}
      {...props}
    />
  );
});

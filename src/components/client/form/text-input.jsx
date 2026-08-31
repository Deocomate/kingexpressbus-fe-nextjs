import { forwardRef } from "react";

export const TextInput = forwardRef(function TextInput(
  {
    type = "text",
    className = "",
    error,
    id,
    disabled,
    ...props
  },
  ref
) {
  const errorId = id && error ? `${id}-error` : undefined;

  return (
    <input
      ref={ref}
      id={id}
      type={type}
      disabled={disabled}
      aria-invalid={error ? "true" : undefined}
      aria-describedby={errorId}
      className={`ksb-form-control h-[46px] w-full px-3.5 text-sm ${
        error ? "border-rose-500 focus-visible:ring-rose-500" : ""
      } ${className}`}
      {...props}
    />
  );
});

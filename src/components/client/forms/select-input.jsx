import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";

export const SelectInput = forwardRef(function SelectInput(
  {
    className = "",
    error,
    id,
    children,
    disabled,
    ...props
  },
  ref
) {
  const errorId = id && error ? `${id}-error` : undefined;

  return (
    <div className="relative w-full">
      <select
        ref={ref}
        id={id}
        disabled={disabled}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={errorId}
        className={`ksb-form-control h-[46px] w-full appearance-none px-3.5 pr-10 text-sm ${
          error ? "border-rose-500 focus-visible:ring-rose-500" : ""
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </div>
  );
});

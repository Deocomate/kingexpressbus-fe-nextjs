/** Titled group in a booking flow, set off by a rule instead of a frame. */
export function BookingSummaryCard({
  title,
  subtitle,
  children,
  className = "",
}) {
  return (
    <section className={`border-t-2 border-ink pt-5 ${className}`}>
      {title && <h2 className="ksb-heading-sm mb-4">{title}</h2>}
      {subtitle && <p className="-mt-3 mb-4 text-muted">{subtitle}</p>}
      {children}
    </section>
  );
}

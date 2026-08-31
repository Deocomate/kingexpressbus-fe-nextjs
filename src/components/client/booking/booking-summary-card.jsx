export function BookingSummaryCard({
  title,
  subtitle,
  children,
  soft = false,
  className = "",
}) {
  return (
    <div
      className={`rounded-panel border border-line bg-surface p-5 md:p-6 ${
        soft ? "bg-panel/60" : ""
      } ${className}`}
    >
      {title && (
        <h2 className="mb-3 font-display text-lg font-bold text-ink">
          {title}
        </h2>
      )}
      {subtitle && <p className="mb-4 text-sm text-muted">{subtitle}</p>}
      {children}
    </div>
  );
}

export function BookingLayout({ main, summary, className = "" }) {
  return (
    <div
      className={`mx-auto grid max-w-6xl gap-8 xl:grid-cols-[minmax(0,1fr)_380px] ${className}`}
    >
      <div className="min-w-0">{main}</div>
      <aside className="sticky-summary hidden space-y-5 xl:block">
        {summary}
      </aside>
    </div>
  );
}

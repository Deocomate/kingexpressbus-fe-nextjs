/** Form with a summary column that stays in view from xl up. */
export function BookingLayout({ main, summary, className = "" }) {
  return (
    <div
      className={`grid gap-12 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-20 ${className}`}
    >
      <div className="min-w-0">{main}</div>
      <aside className="sticky-summary hidden self-start xl:block">{summary}</aside>
    </div>
  );
}

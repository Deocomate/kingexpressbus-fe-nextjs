import { Plus } from "lucide-react";

/**
 * A row that opens in place. Plain <details>, so its content is in the HTML for
 * search engines and it works by tap, mouse and keyboard without script.
 */
export function Disclosure({ title, aside, children }) {
  return (
    <details className="group">
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-4 py-3 hover:bg-brand-50 [&::-webkit-details-marker]:hidden">
        <h3 className="flex-1 font-sans text-lg font-semibold">{title}</h3>
        {aside != null ? <span className="text-muted">{aside}</span> : null}
        <Plus
          className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45"
          aria-hidden="true"
        />
      </summary>
      {children}
    </details>
  );
}

/** items: [{ question, answer }] */
export function FaqList({ items }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <Disclosure key={item.question} title={item.question}>
          <p className="max-w-prose pb-5">{item.answer}</p>
        </Disclosure>
      ))}
    </div>
  );
}

"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Contact FAQ accordion: first item open by default, one open at a time.
 */
export function ContactFaqAccordion({ items }) {
  const [openIndex, setOpenIndex] = useState(0);
  return (
    <div className="mt-5 space-y-3">
      {items.map((faq, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={faq.question ?? index} className="rounded-lg border border-line bg-white">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : index)}
              id={`contact-faq-trigger-${index}`}
              aria-expanded={isOpen}
              aria-controls={`contact-faq-panel-${index}`}
              className="flex w-full items-center justify-between gap-3 p-4 text-left"
            >
              <span className="text-sm font-bold text-ink md:text-base">
                {faq.question}
              </span>
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700 transition ${isOpen ? "rotate-180" : ""}`}
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
            {isOpen && (
              <div
                id={`contact-faq-panel-${index}`}
                role="region"
                aria-labelledby={`contact-faq-trigger-${index}`}
                className="border-t border-line px-4 pb-4 pt-3 text-sm leading-relaxed text-ink/75 md:text-base"
              >
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { HOME_FAQS } from "@/lib/data/faqs";

export default function FaqAccordion() {
  const [expanded, setExpanded] = useState<number | false>(0);

  return (
    <div className="space-y-3">
      {HOME_FAQS.map((faq, idx) => {
        const isOpen = expanded === idx;
        return (
          <div
            key={faq.question}
            className={cn(
              "overflow-hidden rounded-xl border bg-[var(--bg-surface)] transition-colors",
              isOpen
                ? "border-[var(--accent)]"
                : "border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
            )}
          >
            <button
              type="button"
              onClick={() => setExpanded(isOpen ? false : idx)}
              aria-expanded={isOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="font-display text-base font-semibold text-[var(--text-primary)]">
                {faq.question}
              </span>
              {isOpen ? (
                <X className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              ) : (
                <Plus className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              )}
            </button>

            {isOpen && (
              <div className="px-5 pb-5 text-sm leading-relaxed text-[var(--text-muted)]">
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

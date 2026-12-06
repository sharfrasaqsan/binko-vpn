"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Maximize2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

interface GuideImageLightboxProps {
  src: string;
  alt: string;
  caption?: string;
  variant?: "phone" | "desktop";
}

export default function GuideImageLightbox({
  src,
  alt,
  caption,
  variant = "desktop",
}: GuideImageLightboxProps) {
  const [open, setOpen] = useState(false);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const width = variant === "phone" ? 720 : 1200;
  const height = variant === "phone" ? 1280 : 750;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Zoom screenshot: ${alt}`}
        className={cn(
          "group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-left transition-colors hover:border-[var(--accent)]",
          variant === "phone" ? "mx-auto max-w-[240px]" : "aspect-[16/10]"
        )}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />

        <span className="font-mono-num pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-zinc-950/90 px-2 py-1 text-[10px] font-bold tracking-[0.06em] text-emerald-400 opacity-90 transition-opacity group-hover:opacity-100">
          <Maximize2 className="h-3 w-3" />
          TAP TO ZOOM
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close image preview"
            className="fixed top-5 right-5 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 transition-colors hover:border-emerald-500 hover:text-emerald-400"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={src}
              alt={alt}
              width={width}
              height={height}
              className="max-h-[82vh] w-auto rounded-lg object-contain"
            />
            {caption && (
              <p className="font-mono-num px-2 pt-2 text-center text-xs text-zinc-400">
                {caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const WARN = "text-amber-700 dark:text-amber-400";
const WIDTH = 320;

const ENTRIES = [
  { label: "Synced", variant: "secondary", warn: false, description: "Price sourced from distributor" },
  { label: "Manual", variant: "secondary", warn: false, description: "Price entered manually" },
  { label: "Generic", variant: "outline", warn: false, description: "Generic component" },
  { label: "Stale", variant: "outline", warn: true, description: "Price may be out of date" },
  {
    label: "Sunsetting",
    variant: "outline",
    warn: true,
    description: "Device approaching end-of-life. Check availability before buying.",
  },
] as const;

/** The badge legend shown beside the BOM on both the comparison page and the Final Report. */
export default function BomStatusLegend() {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const legendId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Fixed positioning in a portal, so that a card or table cannot clip the legend.
  const show = () => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      setPosition({
        left: Math.max(8, Math.min(rect.left, window.innerWidth - WIDTH - 8)),
        top: rect.bottom + 6,
      });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const close = () => setOpen(false);

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !popupRef.current?.contains(target)) {
        close();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", close, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return (
    <div
      className="relative inline-flex"
      ref={containerRef}
      onMouseEnter={show}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label="BOM status legend"
        aria-expanded={open}
        aria-controls={open ? legendId : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        className="inline-flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Info className="size-4" aria-hidden="true" />
      </button>

      {open &&
        createPortal(
          <div
            id={legendId}
            ref={popupRef}
            className="fixed z-50 rounded-md border bg-popover p-3 text-popover-foreground shadow-md"
            style={{ ...position, width: `min(${WIDTH}px, calc(100vw - 16px))` }}
          >
            <p className="mb-2 text-xs font-semibold">Legend</p>

            <div className="grid grid-cols-[max-content_minmax(0,1fr)] items-start gap-2">
              {ENTRIES.map((entry) => (
                <Fragment key={entry.label}>
                  <Badge
                    variant={entry.variant}
                    className={entry.warn ? `text-[10px] ${WARN}` : "text-[10px]"}
                  >
                    {entry.label === "Sunsetting" && <AlertTriangle aria-hidden="true" />}
                    {entry.label}
                  </Badge>
                  <span className="text-[11px] leading-relaxed text-muted-foreground">
                    {entry.description}
                  </span>
                </Fragment>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * Small "?" next to anything that might be confusing (GST, margin, contingency…).
 * Hover on a laptop, or tap on a tablet, to see the explanation.
 */
export function HelpTip({ children, label = "What does this mean?" }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={(e) => {
            e.preventDefault();
            setOpen((o) => !o);
          }}
          className="inline-grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-muted/40 text-sm font-bold text-muted hover:border-brand hover:text-brand"
        >
          ?
        </button>
      </TooltipTrigger>
      <TooltipContent>{children}</TooltipContent>
    </Tooltip>
  );
}

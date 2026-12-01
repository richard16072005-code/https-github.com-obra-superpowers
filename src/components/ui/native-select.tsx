import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A plain dropdown. Native <select> is the easiest thing to use on a tablet:
 * it opens the device's own big, scrollable picker.
 */
export const NativeSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          "h-12 w-full cursor-pointer appearance-none rounded-xl border-2 border-line bg-white pl-4 pr-11 text-base text-ink",
          "focus:border-brand focus:outline-none disabled:cursor-not-allowed disabled:bg-surface aria-[invalid=true]:border-danger",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
    </div>
  )
);
NativeSelect.displayName = "NativeSelect";

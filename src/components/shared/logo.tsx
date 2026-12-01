/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

/** The company logo (changeable in Settings). */
export function Logo({ className }: { className?: string }) {
  return <img src="/api/logo" alt="Casava Construction" className={cn("h-auto object-contain", className)} />;
}

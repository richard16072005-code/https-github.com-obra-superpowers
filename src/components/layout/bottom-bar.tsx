"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/login/actions";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { BOTTOM_BAR_HREFS, NAV_ITEMS, isActive } from "./nav-items";

/** Bottom bar on portrait tablets and phones (under 1024px). */
export function BottomBar({ userName, roleName }: { userName: string; roleName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const main = NAV_ITEMS.filter((i) => BOTTOM_BAR_HREFS.includes(i.href));
  const more = NAV_ITEMS.filter((i) => !BOTTOM_BAR_HREFS.includes(i.href));
  const moreActive = more.some((i) => isActive(pathname, i.href));

  const tab = "flex min-w-0 flex-1 flex-col items-center justify-start gap-1 px-1 pt-2.5 pb-2 text-center text-[13px] font-semibold leading-tight min-h-16";

  return (
    <>
      <nav
        aria-label="Main menu"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(17_17_17/0.06)] lg:hidden"
      >
        {main.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(tab, active ? "text-brand" : "text-ink")}
            >
              <Icon className="size-6 shrink-0" aria-hidden />
              {item.short ?? item.label}
            </Link>
          );
        })}
        <button type="button" onClick={() => setOpen(true)} className={cn(tab, moreActive ? "text-brand" : "text-ink")}>
          <Menu className="size-6 shrink-0" aria-hidden />
          More
        </button>
      </nav>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent position="bottom">
          <DialogTitle>More</DialogTitle>
          <p className="mt-1 text-base text-muted">
            Signed in as <span className="font-semibold text-ink">{userName}</span> ({roleName})
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {more.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border-2 p-3 text-center text-base font-semibold",
                    active ? "border-brand bg-brand-soft text-brand" : "border-line text-ink hover:bg-surface"
                  )}
                >
                  <Icon className="size-7" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <form action={signOut} className="mt-4">
            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border-2 border-line text-base font-semibold hover:bg-surface"
            >
              <LogOut className="size-5" aria-hidden /> Sign out
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

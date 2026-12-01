"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/login/actions";
import { NAV_ITEMS, isActive } from "./nav-items";

/** Left sidebar on laptops and landscape tablets (1024px and wider). */
export function Sidebar({ userName, roleName }: { userName: string; roleName: string }) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-line bg-white lg:flex">
      <Link href="/" className="block px-6 pb-4 pt-6" aria-label="Casava Construction Hub, go to Home">
        <Image src="/logo.png" alt="Casava Construction" width={542} height={160} priority className="h-auto w-52" />
      </Link>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main menu">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-13 items-center gap-4 rounded-xl px-4 py-2.5 text-lg font-semibold transition-colors",
                active ? "bg-brand text-white shadow-soft" : "text-ink hover:bg-surface"
              )}
            >
              <Icon className="size-6 shrink-0" aria-hidden />
              <span className="leading-tight">
                {item.label}
                {item.hint && (
                  <span className={cn("block text-sm font-medium", active ? "text-white/85" : "text-muted")}>
                    {item.hint}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-4">
        <div className="mb-3 px-2">
          <p className="truncate text-base font-bold">{userName}</p>
          <p className="text-sm text-muted">{roleName}</p>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="flex h-12 w-full items-center gap-3 rounded-xl px-4 text-base font-semibold text-ink hover:bg-surface"
          >
            <LogOut className="size-5" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}

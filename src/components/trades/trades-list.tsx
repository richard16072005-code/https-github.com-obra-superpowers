"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Mail, Phone, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { TRADE_TYPES, categoryLabel } from "@/lib/constants";

export type TradeRow = {
  id: string;
  businessName: string;
  tradeType: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  badge: React.ReactNode;
};

export function TradesList({ trades }: { trades: TradeRow[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return trades.filter(
      (t) =>
        (!type || t.tradeType === type) &&
        (!needle || [t.businessName, t.contactName, t.phone, t.email, categoryLabel(t.tradeType)].some((f) => f?.toLowerCase().includes(needle)))
    );
  }, [trades, q, type]);

  return (
    <>
      <div className="mb-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <Input aria-label="Search trades" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, contact or phone" className="pl-12" />
        </div>
        <NativeSelect aria-label="Filter by trade type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All trade types</option>
          {TRADE_TYPES.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </NativeSelect>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-lg text-muted">No trades match that search.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.map((t) => (
            <li key={t.id} className="flex flex-col rounded-2xl border border-line bg-white shadow-soft transition-shadow duration-200 hover:shadow-md">
              <Link href={`/trades/${t.id}`} className="block flex-1 p-5">
                <p className="text-sm font-semibold uppercase tracking-wide text-brand">{categoryLabel(t.tradeType)}</p>
                <h2 className="mt-1 text-xl font-bold">{t.businessName}</h2>
                {t.contactName && <p className="text-base text-muted">{t.contactName}</p>}
                <div className="mt-3">{t.badge}</div>
              </Link>
              {(t.phone || t.email) && (
                <div className="flex flex-wrap gap-2 border-t border-line p-3">
                  {t.phone && (
                    <a href={`tel:${t.phone.replace(/[^\d+]/g, "")}`} className="flex h-12 items-center gap-2 rounded-xl px-4 text-base font-semibold text-ink hover:bg-surface">
                      <Phone className="size-5 text-brand" aria-hidden /> {t.phone}
                    </a>
                  )}
                  {t.email && (
                    <a href={`mailto:${t.email}`} className="flex h-12 min-w-0 items-center gap-2 rounded-xl px-4 text-base font-semibold text-ink hover:bg-surface">
                      <Mail className="size-5 shrink-0 text-brand" aria-hidden /> <span className="truncate">Email</span>
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

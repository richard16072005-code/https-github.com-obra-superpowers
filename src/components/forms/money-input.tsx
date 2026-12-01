"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { addGst, formatMoney, parseMoney } from "@/lib/money";

/**
 * Dollar amount box. People type dollars ("12450" or "12,450.50"); we keep the text and
 * parse it to cents with the money module (no floats). Optionally shows the inc-GST figure live.
 */
export function MoneyInput({
  id,
  name,
  value,
  onChange,
  placeholder = "e.g. 12,450.00",
  showIncGst,
  gstBps,
  invalid,
  className,
  autoFocus,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  showIncGst?: boolean;
  gstBps?: number;
  invalid?: boolean;
  className?: string;
  autoFocus?: boolean;
}) {
  const cents = parseMoney(value);
  return (
    <div>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-muted">$</span>
        <input
          id={id}
          name={name}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={invalid || (value.trim() !== "" && cents === null)}
          className={cn(
            "flex h-12 w-full rounded-xl border-2 border-line bg-white pl-9 pr-4 text-base text-ink tabular-nums placeholder:text-muted/70",
            "focus:border-brand focus:outline-none aria-[invalid=true]:border-danger",
            className
          )}
        />
      </div>
      {showIncGst && cents !== null && (
        <p className="mt-1.5 text-sm text-muted">
          {formatMoney(cents)} ex GST = <span className="font-semibold text-ink">{formatMoney(addGst(cents, gstBps))} inc GST</span>
        </p>
      )}
      {value.trim() !== "" && cents === null && (
        <p className="mt-1.5 text-sm font-semibold text-danger">Please enter a dollar amount, like 12450 or 12,450.50</p>
      )}
    </div>
  );
}

/** Percentage box: "15" means 15%. */
export function PercentInput({
  id,
  value,
  onChange,
  placeholder = "e.g. 15",
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative max-w-48">
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex h-12 w-full rounded-xl border-2 border-line bg-white pl-4 pr-10 text-base tabular-nums focus:border-brand focus:outline-none"
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-base font-semibold text-muted">%</span>
    </div>
  );
}

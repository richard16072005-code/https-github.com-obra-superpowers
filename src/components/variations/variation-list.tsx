import Link from "next/link";
import { Camera } from "lucide-react";
import { Money, VariationStatusBadge } from "@/components/shared/indicators";
import { categoryLabel, variationNumber, whoPaysLabel } from "@/lib/constants";
import { formatDate } from "@/lib/dates";

export type VariationRow = {
  id: string;
  number: number;
  title: string;
  status: string;
  whoPays: string;
  category: string | null;
  costCents: number;
  priceCents: number;
  raisedAt: Date;
  projectName?: string;
  projectColour?: string;
  photoCount: number;
};

export function VariationList({ rows }: { rows: VariationRow[] }) {
  return (
    <ul className="space-y-3">
      {rows.map((v) => (
        <li key={v.id}>
          <Link
            href={`/variations/${v.id}`}
            className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft transition-shadow duration-200 hover:shadow-md sm:p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-muted">
                <span className="font-bold text-brand">{variationNumber(v.number)}</span>
                {v.projectName && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: v.projectColour }} aria-hidden /> {v.projectName}
                  </span>
                )}
                <span>{formatDate(v.raisedAt)}</span>
                {v.photoCount > 0 && <span className="flex items-center gap-1"><Camera className="size-4" aria-hidden /> {v.photoCount}</span>}
              </p>
              <p className="mt-1 text-lg font-bold">{v.title}</p>
              <p className="text-base text-muted">
                {v.category ? categoryLabel(v.category) : "No trade"} · {whoPaysLabel(v.whoPays)}
              </p>
            </div>
            <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
              <VariationStatusBadge status={v.status} />
              <div className="text-right">
                {v.whoPays === "CLIENT" ? (
                  <>
                    <Money cents={v.priceCents} className="block text-lg font-bold" />
                    <span className="text-sm text-muted">to client, ex GST</span>
                  </>
                ) : (
                  <>
                    <Money cents={v.costCents} className="block text-lg font-bold" />
                    <span className="text-sm text-muted">cost we absorb</span>
                  </>
                )}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

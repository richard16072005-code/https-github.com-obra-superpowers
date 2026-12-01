import { notFound } from "next/navigation";
import { StageList } from "@/components/projects/stage-list";
import { getProject, getTrades } from "@/lib/data";
import { dateToInput, formatDate, overdueText, today } from "@/lib/dates";
import { categoryLabel } from "@/lib/constants";

export default async function SchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, trades] = await Promise.all([getProject(id), getTrades()]);
  if (!p) notFound();
  const now = today();
  return (
    <StageList
      projectId={p.id}
      defaultDate={dateToInput(p.startDate && p.startDate > now ? p.startDate : now)}
      trades={trades.map((t) => ({ id: t.id, name: `${t.businessName} (${categoryLabel(t.tradeType)})` }))}
      stages={p.stages.map((s) => ({
        id: s.id,
        name: s.name,
        startDate: dateToInput(s.startDate),
        endDate: dateToInput(s.endDate),
        startText: formatDate(s.startDate),
        endText: formatDate(s.endDate),
        tradeId: s.tradeId ?? "",
        tradeName: s.trade?.businessName ?? null,
        done: !!s.completedAt,
        overdueText: !s.completedAt && s.endDate < now ? overdueText(s.endDate, now) : null,
        onNow: !s.completedAt && s.startDate <= now && s.endDate >= now,
      }))}
    />
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventDropArg, EventInput } from "@fullcalendar/core";
import type { EventResizeDoneArg } from "@fullcalendar/interaction";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { rescheduleStage } from "@/lib/actions/projects";
import { cn } from "@/lib/utils";

export type CalStage = {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  colour: string;
  start: string; // yyyy-mm-dd (first day)
  end: string; // yyyy-mm-dd (last day, inclusive)
  tradeName: string | null;
  done: boolean;
  overdue: boolean;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pretty = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
/** FullCalendar's all-day end is the day AFTER; ours is the last day. */
const plusDay = (iso: string, n = 1) => new Date(Date.parse(iso + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

type Pending = { id: string; name: string; project: string; from: string; to: string; start: string; end: string; revert: () => void };

export function ScheduleCalendar({ stages, projects, todayIso }: { stages: CalStage[]; projects: { id: string; name: string; colour: string }[]; todayIso: string }) {
  const router = useRouter();
  const cal = useRef<FullCalendar>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const apply = () => setNarrow(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  useEffect(() => {
    if (narrow) cal.current?.getApi().changeView("listMonth");
  }, [narrow]);

  const events: EventInput[] = useMemo(
    () =>
      stages
        .filter((s) => !hidden.includes(s.projectId))
        .map((s) => ({
          id: s.id,
          title: `${s.overdue ? "OVERDUE · " : s.done ? "✓ " : ""}${s.name}: ${s.projectName}`,
          start: s.start,
          end: plusDay(s.end),
          allDay: true,
          backgroundColor: s.done ? "#ffffff" : s.colour,
          borderColor: s.overdue ? "#DC2626" : s.colour,
          textColor: s.done ? "#6B7280" : "#ffffff",
          classNames: [s.overdue ? "cal-overdue" : "", s.done ? "cal-done" : ""],
          editable: !s.done,
          extendedProps: { stage: s },
        })),
    [stages, hidden]
  );

  function ask(arg: EventDropArg | EventResizeDoneArg) {
    const s = arg.event.extendedProps.stage as CalStage;
    const start = toIso(arg.event.start!);
    const end = plusDay(toIso(arg.event.end ?? arg.event.start!), arg.event.end ? -1 : 0);
    setPending({
      id: s.id, name: s.name, project: s.projectName,
      from: s.start === s.end ? pretty(s.start) : `${pretty(s.start)} – ${pretty(s.end)}`,
      to: start === end ? pretty(start) : `${pretty(start)} – ${pretty(end)}`,
      start, end, revert: arg.revert,
    });
  }

  async function confirm() {
    if (!pending) return;
    const res = await rescheduleStage(pending.id, pending.start, pending.end);
    if (!res.ok) {
      pending.revert();
      toast.error(res.error);
    } else {
      toast.success(`${pending.name} moved ✓`);
      router.refresh();
    }
    setPending(null);
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2" aria-label="Show or hide projects">
        {projects.map((p) => {
          const off = hidden.includes(p.id);
          return (
            <button key={p.id} type="button" aria-pressed={!off}
              onClick={() => setHidden(off ? hidden.filter((h) => h !== p.id) : [...hidden, p.id])}
              className={cn("flex h-11 cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-sm font-semibold transition-colors duration-200", off ? "border-line text-muted line-through" : "border-transparent bg-surface text-ink")}>
              <span className="h-3 w-3 rounded-full" style={{ background: off ? "#D1D5DB" : p.colour }} aria-hidden /> {p.name}
            </button>
          );
        })}
      </div>
      <div className="casava-cal rounded-2xl border border-line bg-white p-3 shadow-soft sm:p-5">
        <FullCalendar
          ref={cal}
          plugins={[dayGridPlugin, listPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          initialDate={todayIso}
          now={todayIso}
          firstDay={1}
          locale="en-AU"
          height="auto"
          headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,dayGridWeek,listMonth" }}
          buttonText={{ today: "Today", month: "Month", week: "Week", list: "List" }}
          views={{ listMonth: { listDayFormat: { weekday: "long", day: "numeric", month: "short" }, listDaySideFormat: false } }}
          dayMaxEventRows={4}
          allDayText="All day"
          events={events}
          editable
          eventStartEditable
          eventDurationEditable
          eventDrop={ask}
          eventResize={ask}
          eventClick={(info) => {
            const s = info.event.extendedProps.stage as CalStage;
            router.push(`/projects/${s.projectId}/schedule`);
          }}
          eventDidMount={(info) => {
            const s = info.event.extendedProps.stage as CalStage;
            info.el.title = `${s.name} · ${s.projectName}${s.tradeName ? ` · ${s.tradeName}` : ""}\n${pretty(s.start)} – ${pretty(s.end)}${s.overdue ? "\nOVERDUE" : ""}`;
          }}
          noEventsContent="No stages this month."
        />
      </div>
      <p className="mt-3 text-base text-muted">Drag a stage to move it, or drag its end to make it longer or shorter. Tap a stage to open its project.</p>

      <AlertDialog open={!!pending} onOpenChange={(o) => { if (!o && pending) { pending.revert(); setPending(null); } }}>
        <AlertDialogContent>
          <AlertDialogTitle>Move {pending?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {pending?.project}: from <strong>{pending?.from}</strong> to <strong>{pending?.to}</strong>.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { pending?.revert(); setPending(null); }}>No, put it back</AlertDialogCancel>
            <AlertDialogAction onClick={confirm}>Yes, move it</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

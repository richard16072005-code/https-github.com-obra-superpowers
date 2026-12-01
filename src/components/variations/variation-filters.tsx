"use client";

import { useRouter } from "next/navigation";
import { NativeSelect } from "@/components/ui/native-select";
import { VARIATION_STATUSES } from "@/lib/constants";

export function VariationFilters({ projects, project, status }: { projects: { id: string; name: string }[]; project: string; status: string }) {
  const router = useRouter();
  const go = (p: string, s: string) => {
    const q = new URLSearchParams();
    if (p) q.set("project", p);
    if (s) q.set("status", s);
    router.push(`/variations${q.size ? `?${q}` : ""}`);
  };
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2">
      <NativeSelect aria-label="Filter by project" value={project} onChange={(e) => go(e.target.value, status)}>
        <option value="">All projects</option>
        {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </NativeSelect>
      <NativeSelect aria-label="Filter by step" value={status} onChange={(e) => go(project, e.target.value)}>
        <option value="">Any step</option>
        {VARIATION_STATUSES.map((s) => <option key={s.code} value={s.code}>{s.label}</option>)}
      </NativeSelect>
    </div>
  );
}

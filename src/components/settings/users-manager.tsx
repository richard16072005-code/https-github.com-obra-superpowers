"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Pencil, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/forms/field";
import { ROLES, ROLE_LABELS } from "@/lib/roles";
import { saveUser, type UserInput } from "@/lib/actions/settings";

type Row = { id: string; name: string; email: string; role: string; active: boolean };

export function UsersManager({ users, meId }: { users: Row[]; meId: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState<UserInput | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    const res = await saveUser(editing);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      return toast.error(res.error);
    }
    toast.success(`${editing.name} saved ✓`);
    setEditing(null);
    router.refresh();
  }

  return (
    <>
      <ul className="divide-y divide-line">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold">{u.name} {u.id === meId && <span className="text-muted">(you)</span>}</p>
              <p className="truncate text-sm text-muted">{u.email}</p>
            </div>
            <Badge tone={u.role === "OWNER" ? "brand" : "neutral"}>{ROLE_LABELS[u.role as keyof typeof ROLE_LABELS] ?? u.role}</Badge>
            {!u.active && <Badge tone="warning">Can&apos;t sign in</Badge>}
            <Button variant="ghost" size="icon" aria-label={`Edit ${u.name}`}
              onClick={() => { setErrors({}); setEditing({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active, password: "" }); }}>
              <Pencil className="text-muted" />
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="secondary" className="mt-4" onClick={() => { setErrors({}); setEditing({ name: "", email: "", role: "PROJECT_MANAGER", active: true, password: "" }); }}>
        <UserPlus /> Add a Person
      </Button>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogTitle>{editing?.id ? `Edit ${editing.name}` : "Add a person"}</DialogTitle>
          <DialogDescription>They&apos;ll sign in with their email and this password.</DialogDescription>
          {editing && (
            <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
              <Field label="Name" htmlFor="uName" error={errors.name}>
                <Input id="uName" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Sam Lee" autoFocus />
              </Field>
              <Field label="Email" htmlFor="uEmail" error={errors.email}>
                <Input id="uEmail" type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} placeholder="e.g. sam@casava.com.au" />
              </Field>
              <Field label="Role" htmlFor="uRole" error={errors.role} help="Owner can do everything, including managing who can sign in. Project Manager and Admin can do everything else.">
                <NativeSelect id="uRole" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })}>
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </NativeSelect>
              </Field>
              <Field label={editing.id ? "New password" : "Password"} htmlFor="uPw" optional={!!editing.id} error={errors.password}
                hint={editing.id ? "Leave blank to keep their current password." : "At least 8 characters. Tell them to change it after signing in."}>
                <Input id="uPw" type="text" autoComplete="new-password" value={editing.password} onChange={(e) => setEditing({ ...editing, password: e.target.value })} />
              </Field>
              {editing.id && editing.id !== meId && (
                <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base font-semibold">
                  <input type="checkbox" className="size-5 accent-[var(--color-brand)]" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
                  Can sign in
                </label>
              )}
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}><Check /> {saving ? "Saving…" : "Save"}</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

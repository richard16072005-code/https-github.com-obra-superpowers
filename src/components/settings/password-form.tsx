"use client";

import { useState } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { changeMyPassword } from "@/lib/actions/settings";

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await changeMyPassword(current, next);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      return toast.error(res.error);
    }
    setErrors({});
    setCurrent("");
    setNext("");
    toast.success("Password changed ✓");
  }
  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <Field label="Current password" htmlFor="pwCurrent" error={errors.current}>
        <Input id="pwCurrent" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </Field>
      <Field label="New password" htmlFor="pwNext" error={errors.next} hint="At least 8 characters.">
        <Input id="pwNext" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Button type="submit" variant="secondary"><KeyRound /> Change Password</Button>
    </form>
  );
}

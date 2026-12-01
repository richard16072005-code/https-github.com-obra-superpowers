"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";
import { resetLogo, uploadLogo } from "@/lib/actions/settings";

export function LogoForm({ custom }: { custom: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  async function upload(file: File | undefined) {
    if (!file) return;
    const fd = new FormData();
    fd.append("logo", file);
    setBusy(true);
    const res = await uploadLogo(fd);
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success("Logo updated ✓");
    setVersion((n) => n + 1);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="grid h-32 w-full max-w-xs place-items-center rounded-xl border-2 border-line bg-white p-4">
        <Logo key={version} className="max-h-24 w-auto" />
      </div>
      <div className="flex flex-col gap-3">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
        <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
          <Upload /> {busy ? "Uploading…" : "Change Logo"}
        </Button>
        {custom && (
          <Button variant="ghost" onClick={async () => { await resetLogo(); setVersion((n) => n + 1); toast.success("Back to the original logo ✓"); router.refresh(); }}>
            <RotateCcw /> Use original logo
          </Button>
        )}
        <p className="text-sm text-muted">PNG with a white or clear background works best.</p>
      </div>
    </div>
  );
}

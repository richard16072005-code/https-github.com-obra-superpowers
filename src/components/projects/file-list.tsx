"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, FileText, Image as ImageIcon, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { DeleteButton } from "@/components/shared/delete-button";
import { uploadProjectFiles } from "@/lib/actions/projects";

export type FileRow = { id: string; name: string; url: string; isImage: boolean; sizeText: string; addedText: string };

export function FileList({ projectId, files }: { projectId: string; files: FileRow[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(list: FileList | null) {
    if (!list || list.length === 0) return;
    const fd = new FormData();
    Array.from(list).forEach((f) => fd.append("files", f));
    setBusy(true);
    const res = await uploadProjectFiles(projectId, fd);
    setBusy(false);
    if (input.current) input.current.value = "";
    if (!res.ok) return toast.error(res.error);
    toast.success(`${res.data.count} ${res.data.count === 1 ? "file" : "files"} uploaded ✓`);
    router.refresh();
  }

  const uploadButton = (
    <>
      <input ref={input} type="file" multiple className="sr-only" id="file-upload" onChange={(e) => upload(e.target.files)} />
      <Button size="lg" disabled={busy} onClick={() => input.current?.click()}>
        <Upload /> {busy ? "Uploading…" : "Upload Files"}
      </Button>
    </>
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-lg text-muted">Plans, quotes, permits, photos: anything to do with this job. Up to 25 MB each.</p>
        {uploadButton}
      </div>
      {files.length === 0 ? (
        <EmptyState icon={FileText} title="No files yet">
          Click <strong>Upload Files</strong> to add plans, quotes, council approvals or photos for this job.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white shadow-soft">
          {files.map((f) => (
            <li key={f.id} className="flex items-center gap-4 p-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface text-brand">
                {f.isImage ? <ImageIcon className="size-6" aria-hidden /> : <FileText className="size-6" aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <a href={f.url} target="_blank" rel="noreferrer" className="block truncate text-base font-semibold hover:text-brand">{f.name}</a>
                <p className="text-sm text-muted">{f.sizeText} · {f.addedText}</p>
              </div>
              <Button asChild variant="ghost" size="icon" aria-label={`Download ${f.name}`}>
                <a href={`${f.url}?name=${encodeURIComponent(f.name)}`}><Download className="text-muted" /></a>
              </Button>
              <DeleteButton kind="file" id={f.id} thing={f.name} iconOnly />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

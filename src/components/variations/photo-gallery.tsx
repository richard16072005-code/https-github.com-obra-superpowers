"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addVariationPhotos, removeVariationPhoto, restoreVariationPhoto } from "@/lib/actions/variations";

export function PhotoGallery({ variationId, photos }: { variationId: string; photos: { id: string; url: string }[] }) {
  const router = useRouter();
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [big, setBig] = useState<string | null>(null);

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    const fd = new FormData();
    Array.from(list).forEach((f) => fd.append("photos", f));
    setBusy(true);
    const res = await addVariationPhotos(variationId, fd);
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(`${res.data.count === 1 ? "Photo" : `${res.data.count} photos`} added ✓`);
    router.refresh();
  }

  async function remove(id: string) {
    const res = await removeVariationPhoto(id);
    if (!res.ok) return toast.error(res.error);
    router.refresh();
    toast.success("Photo removed", {
      duration: 10000,
      action: {
        label: "Undo",
        onClick: async () => {
          await restoreVariationPhoto(res.data.variationId, res.data.path, res.data.caption);
          router.refresh();
        },
      },
    });
  }

  return (
    <div>
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
      <input ref={library} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
      {photos.length === 0 ? (
        <p className="mb-4 text-base text-muted">No photos yet. Photos go on the notice to the client.</p>
      ) : (
        <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p.id} className="relative overflow-hidden rounded-xl border border-line">
              <button type="button" onClick={() => setBig(p.url)} className="block w-full cursor-zoom-in" aria-label={`View photo ${i + 1}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Photo ${i + 1}`} className="aspect-square w-full object-cover" />
              </button>
              <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => remove(p.id)}
                className="absolute right-2 top-2 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-ink/80 text-white">
                <X className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" disabled={busy} onClick={() => camera.current?.click()}><Camera /> {busy ? "Uploading…" : "Take a Photo"}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => library.current?.click()}><ImagePlus /> Choose Photos</Button>
      </div>
      {big && (
        <button type="button" onClick={() => setBig(null)} className="fixed inset-0 z-50 grid cursor-zoom-out place-items-center bg-ink/90 p-4" aria-label="Close photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={big} alt="" className="max-h-full max-w-full rounded-xl" />
        </button>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { moveToBin, restoreFromBin, type BinKind } from "@/lib/actions/bin";

/**
 * Delete with a confirmation popup, then a message with an Undo button.
 * `thing` is plain English, e.g. "this project" or "VAR-002".
 */
export function DeleteButton({
  kind,
  id,
  thing,
  detail,
  redirectTo,
  label = "Delete",
  iconOnly,
}: {
  kind: BinKind;
  id: string;
  thing: string;
  detail?: string;
  redirectTo?: string;
  label?: string;
  iconOnly?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function doDelete() {
    setBusy(true);
    const res = await moveToBin(kind, id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Deleted ${thing}`, {
      duration: 10000,
      action: {
        label: "Undo",
        onClick: async () => {
          const r = await restoreFromBin(kind, id);
          if (r.ok) {
            toast.success(`Brought back ${thing} ✓`);
            router.refresh();
          } else toast.error(r.error);
        },
      },
    });
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {iconOnly ? (
          <Button variant="ghost" size="icon" aria-label={`Delete ${thing}`} disabled={busy}>
            <Trash2 className="text-muted" />
          </Button>
        ) : (
          <Button variant="secondary" disabled={busy}>
            <Trash2 /> {label}
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Delete {thing}?</AlertDialogTitle>
        <AlertDialogDescription>
          {detail ?? "You'll be able to undo this straight after."}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction danger onClick={doDelete}>
            Yes, delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

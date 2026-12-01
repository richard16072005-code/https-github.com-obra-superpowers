import { notFound } from "next/navigation";
import { FileList } from "@/components/projects/file-list";
import { getProject } from "@/lib/data";
import { formatDate } from "@/lib/dates";

function size(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default async function FilesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProject(id);
  if (!p) notFound();
  return (
    <FileList
      projectId={p.id}
      files={p.files.map((f) => ({
        id: f.id,
        name: f.originalName,
        url: `/api/uploads/${f.path.split("/").map(encodeURIComponent).join("/")}`,
        isImage: f.mimeType.startsWith("image/"),
        sizeText: size(f.sizeBytes),
        addedText: `Added ${formatDate(f.createdAt)}${f.uploadedBy ? ` by ${f.uploadedBy.name}` : ""}`,
      }))}
    />
  );
}

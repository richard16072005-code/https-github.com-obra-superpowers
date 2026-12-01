import "server-only";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Photos, files and the company logo are saved in the `uploads` folder next to the app
 * (back it up along with the database; the "Download backup" button includes it).
 */
export const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

/** Turn a stored relative path into an absolute one, refusing anything that escapes the uploads folder. */
export function resolveUpload(relative: string): string {
  const full = path.resolve(UPLOAD_ROOT, relative);
  if (!full.startsWith(UPLOAD_ROOT + path.sep)) throw new Error("Bad file path");
  return full;
}

function safeExt(name: string): string {
  const ext = path.extname(name).toLowerCase().replace(/[^a-z0-9.]/g, "");
  return ext.length <= 8 ? ext : "";
}

/** Save an uploaded file; returns its path relative to the uploads folder. */
export async function saveUpload(folder: string, file: File): Promise<string> {
  const dir = resolveUpload(folder + "/x").replace(/[\\/]x$/, "");
  await mkdir(dir, { recursive: true });
  const rel = `${folder}/${randomUUID()}${safeExt(file.name)}`;
  await writeFile(resolveUpload(rel), Buffer.from(await file.arrayBuffer()));
  return rel;
}

/**
 * Save a photo, shrunk to a sensible size and converted to JPEG (so it fits nicely in PDFs
 * and phone photos don't eat the disk). Falls back to saving the original if it can't be read.
 */
export async function savePhoto(folder: string, file: File): Promise<string> {
  const input = Buffer.from(await file.arrayBuffer());
  try {
    const sharp = (await import("sharp")).default;
    const output = await sharp(input).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
    const dir = path.dirname(resolveUpload(`${folder}/x.jpg`));
    await mkdir(dir, { recursive: true });
    const rel = `${folder}/${randomUUID()}.jpg`;
    await writeFile(resolveUpload(rel), output);
    return rel;
  } catch {
    return saveUpload(folder, file);
  }
}

export async function readUpload(relative: string): Promise<Buffer> {
  return readFile(resolveUpload(relative));
}

export function contentTypeFor(file: string): string {
  const ext = path.extname(file).toLowerCase();
  const types: Record<string, string> = {
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp",
    ".pdf": "application/pdf", ".heic": "image/heic", ".txt": "text/plain", ".csv": "text/csv",
    ".doc": "application/msword", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
  return types[ext] ?? "application/octet-stream";
}

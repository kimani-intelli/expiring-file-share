export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_USER_BYTES = 500 * 1024 * 1024;

// The type comes from the file name, because browsers report different types
// for the same file. HTML and SVG are left out because they can run scripts.
const TYPES_BY_EXTENSION: Record<string, string> = {
  csv: "text/csv",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  pdf: "application/pdf",
  png: "image/png",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  webp: "image/webp",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
};

/** For the file picker's accept attribute. */
export const ACCEPTED_EXTENSIONS = Object.keys(TYPES_BY_EXTENSION)
  .map((extension) => `.${extension}`)
  .join(",");

const MAX_NAME_LENGTH = 255;

export type FileCheck =
  | { ok: true; name: string; mimeType: string }
  | { ok: false; error: string };

export function checkFile(file: { name: string; size: number }): FileCheck {
  const name = file.name.trim();
  if (!name || name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: "The file name must be 1 to 255 characters." };
  }

  const extension = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  if (!Object.hasOwn(TYPES_BY_EXTENSION, extension)) {
    return { ok: false, error: "This file type is not allowed." };
  }

  if (!Number.isInteger(file.size) || file.size <= 0) {
    return { ok: false, error: "This file is empty." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: "Files can be up to 50 MB." };
  }

  return { ok: true, name, mimeType: TYPES_BY_EXTENSION[extension] };
}

const VIEWABLE = new Set(["csv", "gif", "jpeg", "jpg", "pdf", "png", "txt", "webp"]);

/** Whether the app can show this file itself. Browsers can't open the others. */
export function canView(name: string): boolean {
  return name.includes(".") && VIEWABLE.has(name.split(".").pop()!.toLowerCase());
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${round(bytes / 1024)} KB`;
  return `${round(bytes / (1024 * 1024))} MB`;
}

/** One decimal place, without a trailing zero. */
function round(amount: number): number {
  return Math.round(amount * 10) / 10;
}

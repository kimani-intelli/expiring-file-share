import type { UploadTarget } from "@/lib/storage";

/** Sends the file to the bucket. Uses XMLHttpRequest because fetch can't report progress. */
export function sendFile(
  target: UploadTarget,
  file: File,
  onProgress: (share: number) => void,
): Promise<boolean> {
  const body = new FormData();
  for (const [key, value] of Object.entries(target.fields)) body.append(key, value);
  // The bucket ignores any field that comes after the file.
  body.append("file", file);

  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onload = () => resolve(request.status >= 200 && request.status < 300);
    request.onerror = () => resolve(false);
    request.open("POST", target.url);
    request.send(body);
  });
}

import { formatBytes } from "@/lib/file-rules";
import type { StoredFile } from "@/lib/files";
import type { ShareLink } from "@/lib/links";
import { DeleteButton } from "./delete-button";
import { SharePanel } from "./share-panel";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export function FileList({ files, links }: { files: StoredFile[]; links: ShareLink[] }) {
  if (files.length === 0) return <p>You have no files yet.</p>;

  return (
    <ul className="divide-y divide-neutral-200">
      {files.map((file) => (
        <li key={file.id} className="flex flex-wrap items-center justify-between gap-4 py-6">
          <div className="min-w-0">
            <p className="font-medium break-words">{file.name}</p>
            <p className="text-sm text-neutral-600">
              {formatBytes(file.sizeBytes)}, uploaded {dateFormat.format(file.createdAt)}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={`/files/${file.id}/download`}
              aria-label={`Download ${file.name}`}
              className="underline"
            >
              Download
            </a>
            <DeleteButton fileId={file.id} fileName={file.name} />
          </div>
          <SharePanel
            fileId={file.id}
            fileName={file.name}
            links={links.filter((link) => link.fileId === file.id)}
          />
        </li>
      ))}
    </ul>
  );
}

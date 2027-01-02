import { FileType } from "@/components/file-type";
import { DownloadIcon } from "@/components/icons";
import { formatBytes } from "@/lib/file-rules";
import type { StoredFile } from "@/lib/files";
import type { ShareLink } from "@/lib/links";
import { DeleteButton } from "./delete-button";
import { SharePanel } from "./share-panel";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export function FileList({ files, links }: { files: StoredFile[]; links: ShareLink[] }) {
  if (files.length === 0) return <EmptyList />;

  return (
    <ul className="files">
      {files.map((file) => (
        <li key={file.id} className="file-row">
          <FileType name={file.name} />
          <div className="flex min-w-0 items-start justify-between gap-x-6 gap-y-3 has-[[role=group]]:flex-wrap">
            <div className="min-w-0">
              <h2 className="text-lg leading-snug font-semibold tracking-[-0.015em] break-words">{file.name}</h2>
              <p className="text-ink-soft">
                {formatBytes(file.sizeBytes)}, added {dateFormat.format(file.createdAt)}
              </p>
            </div>
            <div className="-mt-1 flex items-center gap-1 max-sm:-mr-2">
              <a
                href={`/files/${file.id}/download`}
                aria-label={`Download ${file.name}`}
                className="icon-btn"
              >
                <DownloadIcon />
              </a>
              <DeleteButton fileId={file.id} fileName={file.name} />
            </div>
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

function EmptyList() {
  return (
    <div className="files px-6 py-14 text-center">
      <p className="text-xl font-semibold tracking-[-0.02em]">You have no files yet.</p>
      <p className="mt-1.5 text-ink-soft">Add one above, then make a link for it here.</p>
    </div>
  );
}

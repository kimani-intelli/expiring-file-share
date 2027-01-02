import type { StoredFile } from "@/lib/files";
import type { ShareLink } from "@/lib/links";
import { FileRow } from "./file-row";

export function FileList({ files, links }: { files: StoredFile[]; links: ShareLink[] }) {
  if (files.length === 0) {
    return (
      <p className="py-12 text-center text-lg text-ink-soft">
        Files you add will show up here, ready to share.
      </p>
    );
  }

  return (
    <ul className="files">
      {files.map(({ id, name, sizeBytes, createdAt }) => (
        // Only what the page shows. The storage path stays on the server.
        <FileRow
          key={id}
          file={{ id, name, sizeBytes, createdAt }}
          links={links.filter((link) => link.fileId === id)}
        />
      ))}
    </ul>
  );
}

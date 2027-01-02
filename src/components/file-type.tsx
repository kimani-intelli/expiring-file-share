/** A small page labeled with the file's type. The name is always next to it. */
export function FileType({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="file-type">
      {name.split(".").pop()!.slice(0, 4).toUpperCase()}
    </span>
  );
}

const KINDS = {
  image: { paper: "#f8f5ec", fold: "#d3cbb8" },
  document: { paper: "#84a2c6", fold: "#5f7fa6" },
  sheet: { paper: "#9bae86", fold: "#75895f" },
  slides: { paper: "#c5704b", fold: "#9c5235" },
  archive: { paper: "#e0b3a4", fold: "#bd8674" },
} as const;

export type FileKind = keyof typeof KINDS;

const KIND_BY_EXTENSION: Record<string, FileKind> = {
  csv: "sheet",
  gif: "image",
  jpeg: "image",
  jpg: "image",
  png: "image",
  pptx: "slides",
  webp: "image",
  xlsx: "sheet",
  zip: "archive",
};

export function getFileKind(fileName: string): FileKind {
  const extension = fileName.split(".").pop()!.toLowerCase();
  return KIND_BY_EXTENSION[extension] ?? "document";
}

/** A cut-paper sheet with a folded corner. Decoration, so it is hidden from readers. */
export function FileSheet({ kind, className }: { kind: FileKind; className?: string }) {
  const { paper, fold } = KINDS[kind];
  return (
    <svg viewBox="0 0 96 120" aria-hidden="true" className={className}>
      <path d="M2 2h66l26 26v90H2z" fill={paper} />
      <Picture kind={kind} />
      <path d="M68 2l26 26H68z" fill={fold} />
    </svg>
  );
}

function Picture({ kind }: { kind: FileKind }) {
  switch (kind) {
    case "image":
      return (
        <>
          <path d="M12 38h72v68H12z" fill="#84a2c6" />
          <circle cx="66" cy="56" r="8" fill="#e3c654" />
          <path d="M12 92l22-30 18 24 9-11 23 27v4H12z" fill="#75895f" />
          <path d="M34 62l18 24 6 20H34z" fill="#5d6f4b" />
          <path d="M12 98h72v8H12z" fill="#c5704b" />
        </>
      );
    case "document":
      return (
        <path
          d="M14 42h54v7H14zM14 58h66v7H14zM14 74h66v7H14zM14 90h40v7H14z"
          fill="#f8f5ec"
        />
      );
    case "sheet":
      return (
        <>
          <path d="M14 42h68v60H14z" fill="#f8f5ec" />
          <path d="M14 42h68v13H14z" fill="#1f1e1c" />
          <path d="M36 55h3v47h-3zM58 55h3v47h-3zM14 69h68v3H14zM14 85h68v3H14z" fill="#9bae86" />
        </>
      );
    case "slides":
      return (
        <>
          <path d="M14 44h68v50H14z" fill="#f8f5ec" />
          <path d="M24 74h10v12H24zM42 64h10v22H42z" fill="#1f1e1c" />
          <path d="M60 54h10v32H60z" fill="#c5704b" />
        </>
      );
    case "archive":
      return (
        <>
          <path
            d="M34 2h8v9h-8zM42 11h8v9h-8zM34 20h8v9h-8zM42 29h8v9h-8zM34 38h8v9h-8zM42 47h8v9h-8z"
            fill="#1f1e1c"
          />
          <path d="M31 58h22v30H31z" fill="#1f1e1c" />
          <path d="M38 72h8v10h-8z" fill="#e0b3a4" />
        </>
      );
  }
}

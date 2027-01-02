import { splitText } from "./split-text";

export interface Page {
  /** In CSS pixels, at the size it is meant to be seen. */
  width: number;
  height: number;
  draw: (canvas: HTMLCanvasElement) => Promise<void>;
  /** What the page says, for screen readers. */
  readText: () => Promise<string>;
}

export interface OpenFile {
  pages: Page[];
  close: () => void;
}

/** Turns a file into pages that can be drawn. Nothing is saved on the device. */
export function readPages(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<OpenFile> {
  const extension = name.split(".").pop()!.toLowerCase();
  if (extension === "pdf") return readPdf(bytes);
  if (extension === "txt" || extension === "csv") return readText(bytes);
  return readImage(bytes);
}

async function readImage(bytes: Uint8Array<ArrayBuffer>): Promise<OpenFile> {
  const image = await createImageBitmap(new Blob([bytes]));
  bytes.fill(0);
  return {
    pages: [
      {
        width: image.width,
        height: image.height,
        draw: async (canvas) =>
          canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height),
        readText: async () => "",
      },
    ],
    close: () => image.close(),
  };
}

const SHEET = { width: 816, height: 1056, margin: 64, line: 22 };
const TEXT_FONT = "15px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

async function readText(bytes: Uint8Array<ArrayBuffer>): Promise<OpenFile> {
  const text = new TextDecoder().decode(bytes);
  bytes.fill(0);

  const ruler = document.createElement("canvas").getContext("2d")!;
  ruler.font = TEXT_FONT;
  const columns = Math.floor((SHEET.width - SHEET.margin * 2) / ruler.measureText("0").width);
  const rows = Math.floor((SHEET.height - SHEET.margin * 2) / SHEET.line);
  const sheets = splitText(text, columns, rows);

  return {
    pages: sheets.map((lines) => ({
      width: SHEET.width,
      height: SHEET.height,
      draw: async (canvas) => {
        const pen = canvas.getContext("2d")!;
        pen.fillStyle = "#fff";
        pen.fillRect(0, 0, canvas.width, canvas.height);
        pen.scale(canvas.width / SHEET.width, canvas.height / SHEET.height);
        pen.fillStyle = "#151412";
        pen.font = TEXT_FONT;
        lines.forEach((line, index) =>
          pen.fillText(line, SHEET.margin, SHEET.margin + SHEET.line * (index + 0.75)),
        );
      },
      readText: async () => lines.join("\n"),
    })),
    close: () => {
      sheets.length = 0;
    },
  };
}

async function readPdf(bytes: Uint8Array<ArrayBuffer>): Promise<OpenFile> {
  // Only loaded for PDFs, because it is by far the largest part of the app.
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf/worker.mjs";
  const task = pdfjs.getDocument({
    data: bytes,
    cMapUrl: "/pdf/cmaps/",
    standardFontDataUrl: "/pdf/standard_fonts/",
    wasmUrl: "/pdf/wasm/",
    iccUrl: "/pdf/iccs/",
  });
  const document = await task.promise;

  const pages = await Promise.all(
    Array.from({ length: document.numPages }, async (_, index): Promise<Page> => {
      const page = await document.getPage(index + 1);
      const { width, height } = page.getViewport({ scale: 1 });
      return {
        // A PDF point is 1/72 of an inch, and a CSS pixel is 1/96.
        width: (width * 96) / 72,
        height: (height * 96) / 72,
        draw: async (canvas) => {
          const viewport = page.getViewport({ scale: canvas.width / width });
          await page.render({ canvas, viewport }).promise;
        },
        readText: async () => {
          const { items } = await page.getTextContent();
          return items.map((item) => ("str" in item ? item.str : "")).join(" ");
        },
      };
    }),
  );
  return { pages, close: () => void task.destroy() };
}

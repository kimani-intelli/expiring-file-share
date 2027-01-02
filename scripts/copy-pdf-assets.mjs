// Copies the files that PDF.js loads in the browser. They come from the installed
// package, so the site never asks another company's server for them.
import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const from = new URL("../node_modules/pdfjs-dist/", import.meta.url);
const to = new URL("../public/pdf/", import.meta.url);

await rm(to, { recursive: true, force: true });
await mkdir(to, { recursive: true });
for (const folder of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  await cp(fileURLToPath(new URL(folder, from)), fileURLToPath(new URL(folder, to)), {
    recursive: true,
  });
}
await cp(
  fileURLToPath(new URL("build/pdf.worker.min.mjs", from)),
  fileURLToPath(new URL("worker.mjs", to)),
);

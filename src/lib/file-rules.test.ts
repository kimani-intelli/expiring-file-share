import { describe, expect, it } from "vitest";
import { checkFile, formatBytes, MAX_FILE_BYTES } from "./file-rules";

describe("checkFile", () => {
  it("accepts an allowed file and works out its type", () => {
    expect(checkFile({ name: " Report.PDF ", size: 10 })).toEqual({
      ok: true,
      name: "Report.PDF",
      mimeType: "application/pdf",
    });
  });

  it("accepts a file of exactly 50 MB", () => {
    expect(checkFile({ name: "a.zip", size: MAX_FILE_BYTES }).ok).toBe(true);
  });

  it.each([
    ["over 50 MB", { name: "a.zip", size: MAX_FILE_BYTES + 1 }],
    ["empty", { name: "a.txt", size: 0 }],
    ["not a real size", { name: "a.txt", size: NaN }],
    ["a script type", { name: "page.html", size: 1 }],
    ["hiding its real extension", { name: "photo.png.exe", size: 1 }],
    ["missing an extension", { name: "pdf", size: 1 }],
    ["named after an object property", { name: "a.constructor", size: 1 }],
    ["missing a name", { name: "  ", size: 1 }],
  ])("refuses a file that is %s", (_, file) => {
    expect(checkFile(file).ok).toBe(false);
  });
});

describe("formatBytes", () => {
  it.each([
    [512, "512 B"],
    [1536, "1.5 KB"],
    [MAX_FILE_BYTES, "50.0 MB"],
  ])("shows %i as %s", (bytes, expected) => {
    expect(formatBytes(bytes)).toBe(expected);
  });
});

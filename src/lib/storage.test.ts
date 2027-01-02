import { beforeAll, describe, expect, it, vi } from "vitest";
import { createDownloadUrl, createUploadTarget, getContentDisposition } from "./storage";

beforeAll(() => {
  vi.stubEnv("BUCKET", "test-bucket");
  vi.stubEnv("ENDPOINT", "https://storage.example.com");
  vi.stubEnv("REGION", "auto");
  vi.stubEnv("ACCESS_KEY_ID", "test-id");
  vi.stubEnv("SECRET_ACCESS_KEY", "test-secret");
});

describe("createUploadTarget", () => {
  it("signs the path, type and exact size into the upload", async () => {
    const { fields } = await createUploadTarget("user_1/file_1", "application/pdf", 2048);
    const policy = JSON.parse(Buffer.from(fields.Policy, "base64").toString());

    expect(policy.conditions).toContainEqual(["content-length-range", 2048, 2048]);
    expect(policy.conditions).toContainEqual(["eq", "$Content-Type", "application/pdf"]);
    expect(policy.conditions).toContainEqual({ key: "user_1/file_1" });
  });
});

describe("createDownloadUrl", () => {
  it("lasts 60 seconds and forces a download", async () => {
    const url = new URL(await createDownloadUrl("user_1/file_1", "report.pdf"));

    expect(url.searchParams.get("X-Amz-Expires")).toBe("60");
    expect(url.searchParams.get("response-content-disposition")).toBe(
      "attachment; filename*=UTF-8''report.pdf",
    );
  });
});

describe("getContentDisposition", () => {
  it("escapes characters that could break the header", () => {
    expect(getContentDisposition('a"\r\nb (1).pdf')).toBe(
      "attachment; filename*=UTF-8''a%22%0D%0Ab%20%281%29.pdf",
    );
  });
});

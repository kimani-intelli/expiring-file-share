import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireEnv } from "./env";

const UPLOAD_SECONDS = 10 * 60;
const DOWNLOAD_SECONDS = 60;

let client: S3Client | undefined;

function getClient(): S3Client {
  client ??= new S3Client({
    endpoint: requireEnv("ENDPOINT"),
    region: requireEnv("REGION"),
    credentials: {
      accessKeyId: requireEnv("ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("SECRET_ACCESS_KEY"),
    },
  });
  return client;
}

/** The user ID comes from the session, so nobody can aim at another folder. */
export function getStoragePath(userId: string, fileId: string): string {
  return `${userId}/${fileId}`;
}

export interface UploadTarget {
  url: string;
  fields: Record<string, string>;
}

/** The bucket itself refuses an upload that breaks these conditions. */
export function createUploadTarget(
  path: string,
  mimeType: string,
  sizeBytes: number,
): Promise<UploadTarget> {
  return createPresignedPost(getClient(), {
    Bucket: requireEnv("BUCKET"),
    Key: path,
    Fields: { "Content-Type": mimeType },
    Conditions: [
      ["content-length-range", sizeBytes, sizeBytes],
      ["eq", "$Content-Type", mimeType],
    ],
    Expires: UPLOAD_SECONDS,
  });
}

/** Returns the size of a stored file, or null if it was never uploaded. */
export async function getStoredSize(path: string): Promise<number | null> {
  try {
    const { ContentLength } = await getClient().send(
      new HeadObjectCommand({ Bucket: requireEnv("BUCKET"), Key: path }),
    );
    return ContentLength ?? null;
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}

export function createDownloadUrl(path: string, fileName: string): Promise<string> {
  return getSignedUrl(
    getClient(),
    new GetObjectCommand({
      Bucket: requireEnv("BUCKET"),
      Key: path,
      ResponseContentDisposition: getContentDisposition(fileName),
    }),
    { expiresIn: DOWNLOAD_SECONDS },
  );
}

/** A short-lived address for an encrypted copy. It is no use without the key. */
export function createCopyUrl(path: string): Promise<string> {
  return getSignedUrl(
    getClient(),
    new GetObjectCommand({ Bucket: requireEnv("BUCKET"), Key: path }),
    { expiresIn: DOWNLOAD_SECONDS },
  );
}

export async function readStoredFile(path: string): Promise<Uint8Array> {
  const { Body } = await getClient().send(
    new GetObjectCommand({ Bucket: requireEnv("BUCKET"), Key: path }),
  );
  if (!Body) throw new Error("The stored file is empty.");
  return Body.transformToByteArray();
}

export async function writeStoredFile(path: string, body: Uint8Array): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: requireEnv("BUCKET"),
      Key: path,
      Body: body,
      ContentType: "application/octet-stream",
    }),
  );
}

export async function removeStoredFile(path: string): Promise<void> {
  await getClient().send(
    new DeleteObjectCommand({ Bucket: requireEnv("BUCKET"), Key: path }),
  );
}

/** Includes uploads that were never finished, which the database may not know about. */
export async function removeAllStoredFiles(userId: string): Promise<void> {
  const Bucket = requireEnv("BUCKET");
  // The slash matters: without it, "user_1" would also match "user_10".
  const Prefix = getStoragePath(userId, "");

  let ContinuationToken: string | undefined;
  do {
    const page = await getClient().send(
      new ListObjectsV2Command({ Bucket, Prefix, ContinuationToken }),
    );
    const Objects = (page.Contents ?? []).map(({ Key }) => ({ Key }));
    if (Objects.length > 0) {
      const { Errors } = await getClient().send(
        new DeleteObjectsCommand({ Bucket, Delete: { Objects, Quiet: true } }),
      );
      // The bucket reports failed deletes here instead of throwing.
      if (Errors?.length) throw new Error(`Could not delete ${Errors.length} stored files.`);
    }
    ContinuationToken = page.NextContinuationToken;
  } while (ContinuationToken);
}

/** Always downloads, never opens in the browser. Supports non-English names. */
export function getContentDisposition(fileName: string): string {
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename*=UTF-8''${encoded}`;
}

// lib/r2.ts — Cloudflare R2 upload helper using S3-compatible SDK
import { S3Client, PutObjectCommand, ListObjectsV2Command, DeleteObjectsCommand, ListObjectsV2CommandOutput } from "@aws-sdk/client-s3";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!;
const accessKeyId = process.env.CLOUDFLARE_ACCESS_KEY_ID!;
const secretAccessKey = process.env.CLOUDFLARE_SECRET_ACCESS_KEY!;
const bucketName = process.env.CLOUDFLARE_BUCKET_NAME!;
const bucketUrl = process.env.CLOUDFLARE_BUCKET_URL!; // public URL prefix

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

/**
 * Upload a file buffer to R2 and return the public URL.
 * @param key - The object key (path) in the bucket, e.g. "avatars/userId.jpg"
 * @param body - The file content as Buffer or Uint8Array
 * @param contentType - MIME type, e.g. "image/jpeg"
 */
export async function uploadToR2(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<string> {
  await s3.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );

  // Return the public URL
  return `${bucketUrl}/${key}`;
}

/**
 * Delete a single object by key from the R2 bucket.
 */
export async function deleteObjectFromR2(key: string): Promise<void> {
  try {
    await s3.send(
      new DeleteObjectsCommand({
        Bucket: bucketName,
        Delete: { Objects: [{ Key: key }] },
      })
    );
  } catch (err) {
    console.warn("Failed to delete object from R2:", key, err);
    throw err;
  }
}

/**
 * Delete all objects that match a prefix (e.g., listings/slug-id/).
 */
export async function deletePrefixFromR2(prefix: string): Promise<void> {
  try {
    let continuationToken: string | undefined = undefined;
    do {
      const listResp: ListObjectsV2CommandOutput = await s3.send(
        new ListObjectsV2Command({ Bucket: bucketName, Prefix: prefix, ContinuationToken: continuationToken })
      );

      const contents = listResp.Contents || [];
      if (contents.length > 0) {
        const objects = contents.filter(Boolean).map((c) => ({ Key: c.Key! }));
        // Delete up to 1000 at a time
        await s3.send(
          new DeleteObjectsCommand({ Bucket: bucketName, Delete: { Objects: objects } })
        );
      }

      continuationToken = listResp.IsTruncated ? listResp.NextContinuationToken : undefined;
    } while (continuationToken);
  } catch (err) {
    console.warn("Failed to delete prefix from R2:", prefix, err);
    throw err;
  }
}

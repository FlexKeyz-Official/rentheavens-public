// lib/r2.ts — Cloudflare R2 upload helper using S3-compatible SDK
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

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

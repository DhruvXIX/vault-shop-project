import "server-only";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export function isR2Configured() {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET,
  );
}

function r2Client() {
  if (!isR2Configured()) throw new Error("R2 is not configured.");
  return new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
}

/** Public URL for an object, or null when no public bucket domain is configured. */
export function r2PublicUrl(key: string) {
  const base = process.env.R2_PUBLIC_URL?.trim().replace(/\/$/, "");
  return base ? `${base}/${key}` : null;
}

export async function presignProductImageUpload(input: { key: string; contentType: string }) {
  const cmd = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET!,
    Key: input.key,
    ContentType: input.contentType,
  });
  return getSignedUrl(r2Client(), cmd, { expiresIn: 10 * 60 });
}

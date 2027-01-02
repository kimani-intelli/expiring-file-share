// Lets browsers on the given sites use the bucket: POST to upload, and GET to
// open the encrypted copy behind a view-only link. Replaces earlier rules.
// Usage: npm run bucket:setup -- https://example.com
import { PutBucketCorsCommand, S3Client } from "@aws-sdk/client-s3";

const names = ["BUCKET", "ENDPOINT", "REGION", "ACCESS_KEY_ID", "SECRET_ACCESS_KEY"];
const missing = names.filter((name) => !process.env[name]);
if (missing.length > 0) throw new Error(`Set these in .env.local first: ${missing.join(", ")}`);

const sites = process.argv.slice(2).map((site) => new URL(site).origin);
const allowedOrigins = sites.length > 0 ? sites : ["http://localhost:3000"];

const client = new S3Client({
  endpoint: process.env.ENDPOINT,
  region: process.env.REGION,
  credentials: {
    accessKeyId: process.env.ACCESS_KEY_ID,
    secretAccessKey: process.env.SECRET_ACCESS_KEY,
  },
});

await client.send(
  new PutBucketCorsCommand({
    Bucket: process.env.BUCKET,
    CORSConfiguration: {
      CORSRules: [
        {
          AllowedMethods: ["POST", "GET"],
          AllowedOrigins: allowedOrigins,
          AllowedHeaders: ["*"],
          // Railway rejects a rule without this. Browsers cache the answer for an hour.
          MaxAgeSeconds: 3600,
        },
      ],
    },
  }),
);
console.log(`Uploads and viewing are allowed from: ${allowedOrigins.join(", ")}`);

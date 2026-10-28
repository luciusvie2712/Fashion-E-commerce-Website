import { loadEnv } from 'vite';
import { S3Client, HeadObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const env = loadEnv('production', process.cwd(), 'R2_');
const required = [
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET_NAME',
  'R2_PUBLIC_BASE_URL',
];
if (!env.R2_ENDPOINT) required.push('R2_ACCOUNT_ID');
for (const key of required) {
  if (!env[key]?.trim()) throw new Error(`Missing ${key}`);
}
const base = env.R2_PUBLIC_BASE_URL.trim().replace(/\/+$/, '');
const publicUrl = new URL(base);
if (
  publicUrl.protocol !== 'https:' ||
  publicUrl.username ||
  publicUrl.password ||
  publicUrl.search ||
  publicUrl.hash
) {
  throw new Error(
    'R2_PUBLIC_BASE_URL must be a public HTTPS URL without credentials, query or hash',
  );
}
const endpoint = new URL(
  env.R2_ENDPOINT || `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
);
if (endpoint.protocol !== 'https:' || !endpoint.hostname.endsWith('.r2.cloudflarestorage.com')) {
  throw new Error('R2_ENDPOINT must be a Cloudflare R2 HTTPS endpoint');
}
const source = path.resolve(env.R2_SOURCE_DIR || 'public');
const publicRoot = path.resolve('public');
if (source !== publicRoot && !source.startsWith(`${publicRoot}${path.sep}`)) {
  throw new Error('R2_SOURCE_DIR must stay inside this project public directory');
}
const prefix = (env.R2_KEY_PREFIX || '').replace(/^\/+|\/+$/g, '');
if (prefix.split('/').some((part) => part === '.' || part === '..'))
  throw new Error('Invalid R2_KEY_PREFIX');
const mime = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
};
const files = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (entry.isFile() && mime[path.extname(file).toLowerCase()]) files.push(file);
  }
}
await walk(source);
files.sort();
const client = new S3Client({
  endpoint: endpoint.href,
  region: env.R2_REGION || 'auto',
  credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
  requestChecksumCalculation: 'WHEN_REQUIRED',
  maxAttempts: 3,
});
const dryRun = process.argv.includes('--dry-run');
const report = { bucket: env.R2_BUCKET_NAME, prefix, dryRun, files: [], failures: [] };
let cursor = 0;
console.log(
  `${dryRun ? 'Plan' : 'Upload'}: ${files.length} images -> ${env.R2_BUCKET_NAME}/${prefix}`,
);
async function worker() {
  while (cursor < files.length) {
    const file = files[cursor++];
    const relative = path.relative(publicRoot, file).split(path.sep).join('/');
    const key = [prefix, relative].filter(Boolean).join('/');
    const url = `${base}/${key.split('/').map(encodeURIComponent).join('/')}`;
    try {
      const body = await readFile(file);
      const sha256 = createHash('sha256').update(body).digest('hex');
      let status = 'planned';
      if (!dryRun) {
        let existing;
        try {
          existing = await client.send(
            new HeadObjectCommand({ Bucket: env.R2_BUCKET_NAME, Key: key }),
          );
        } catch (error) {
          if (error.$metadata?.httpStatusCode !== 404) throw error;
        }
        status =
          existing?.Metadata?.sha256 === sha256 && existing.ContentLength === body.length
            ? 'unchanged'
            : 'uploaded';
        if (status === 'uploaded') {
          await client.send(
            new PutObjectCommand({
              Bucket: env.R2_BUCKET_NAME,
              Key: key,
              Body: body,
              ContentType: mime[path.extname(file).toLowerCase()],
              CacheControl: 'public, max-age=3600',
              Metadata: { sha256 },
            }),
          );
        }
        // Read anonymously, not with S3 credentials: this is the URL the browser uses.
        const response = await fetch(url, {
          signal: AbortSignal.timeout(30000),
          cache: 'no-store',
        });
        if (!response.ok) throw new Error(`Public GET returned HTTP ${response.status}`);
        const remote = Buffer.from(await response.arrayBuffer());
        if (createHash('sha256').update(remote).digest('hex') !== sha256)
          throw new Error('Public image content mismatch');
      }
      report.files.push({ local: `/${relative}`, key, url, bytes: body.length, sha256, status });
      console.log(`${status}: ${relative}`);
    } catch (error) {
      // Never dump SDK requests, environment variables or credentials.
      const reason = error.$metadata?.httpStatusCode
        ? `S3 HTTP ${error.$metadata.httpStatusCode}`
        : error.name === 'Error'
          ? error.message
          : error.name;
      report.failures.push({ local: `/${relative}`, reason });
      console.error(`FAILED: ${relative} (${reason})`);
    }
  }
}
try {
  await Promise.all(Array.from({ length: 4 }, worker));
  await mkdir('.tmp', { recursive: true });
  await writeFile('.tmp/r2-upload-report.json', JSON.stringify(report, null, 2));
  console.log(
    `Result: ${report.files.length} succeeded, ${report.failures.length} failed. Report: .tmp/r2-upload-report.json`,
  );
  if (report.failures.length) process.exitCode = 1;
} finally {
  client.destroy();
}

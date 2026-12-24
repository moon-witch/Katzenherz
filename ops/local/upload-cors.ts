import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { S3Client, GetBucketCorsCommand, PutBucketCorsCommand } from '@aws-sdk/client-s3'
import { local } from './config'

// One-time owner for the isolated Compose bucket. Never elevate application keys.
const accessKeyId = 'GK' + randomBytes(12).toString('hex')
const secretAccessKey = randomBytes(32).toString('hex')
function garage(...args: string[]) {
  execFileSync(
    'docker',
    ['compose', 'exec', '-T', '-e', 'RUST_LOG=error', 'garage', '/garage', ...args],
    { stdio: 'ignore' },
  )
}
const Bucket = 'kh-staged'
const client = new S3Client({
  region: 'garage',
  endpoint: local.S3_ENDPOINT,
  credentials: { accessKeyId, secretAccessKey },
  forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED',
})
garage('key', 'import', '--yes', '-n', 'cors-' + accessKeyId, accessKeyId, secretAccessKey)
try {
  garage('bucket', 'allow', '--owner', '--key', accessKeyId, Bucket)
  const rules = await client
    .send(new GetBucketCorsCommand({ Bucket }))
    .then((r) => r.CORSRules ?? [])
    .catch((e) => {
      if (e.$metadata?.httpStatusCode === 404) return []
      throw e
    })
  const origins = [...new Set(['http://localhost:54173', local.ORIGIN])]
  if (!origins.every((origin) => ['localhost', '127.0.0.1'].includes(new URL(origin).hostname)))
    throw Error('Local origins only')
  await client.send(
    new PutBucketCorsCommand({
      Bucket,
      CORSConfiguration: {
        CORSRules: [
          ...rules.filter((r) => !r.ID?.startsWith('kh-local-editor')),
          ...origins.map((origin, i) => ({
            ID: 'kh-local-editor-' + i,
            AllowedOrigins: [origin],
            AllowedMethods: ['PUT'],
            AllowedHeaders: ['content-type'],
            ExposeHeaders: ['ETag'],
            MaxAgeSeconds: 300,
          })),
        ],
      },
    }),
  )
} finally {
  garage('key', 'delete', '--yes', accessKeyId)
}

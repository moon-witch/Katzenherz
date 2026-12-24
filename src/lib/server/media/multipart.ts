import {
  S3Client,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  ListPartsCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { partSize, type Ticket } from '../../offline/transfer'
import { createHash } from 'node:crypto'
import { error } from '@sveltejs/kit'
const Bucket = 'kh-staged'
export type Upload = { Key: string; UploadId: string }
export function multipart(config: {
  S3_ENDPOINT: string
  S3_UPLOAD_ENDPOINT?: string
  S3_STAGED_KEY: string
  S3_STAGED_SECRET: string
}) {
  const options = {
    region: 'garage',
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED' as const,
    credentials: { accessKeyId: config.S3_STAGED_KEY, secretAccessKey: config.S3_STAGED_SECRET },
  }
  const s3 = new S3Client({ ...options, endpoint: config.S3_ENDPOINT })
  const signing = new S3Client({
    ...options,
    endpoint: config.S3_UPLOAD_ENDPOINT ?? config.S3_ENDPOINT,
  })
  const timeout = () => ({ abortSignal: AbortSignal.timeout(15000) })
  async function start(): Promise<Upload> {
    const Key = 'incoming/' + crypto.randomUUID()
    const { UploadId } = await s3.send(new CreateMultipartUploadCommand({ Bucket, Key }), timeout())
    if (!UploadId) error(502)
    return { Key, UploadId }
  }
  async function list(upload: Upload, size: number) {
    try {
      const { Parts = [] } = await s3.send(new ListPartsCommand({ Bucket, ...upload }), timeout())
      return Parts.map(({ PartNumber, ETag, Size }) => {
        if (!PartNumber || !ETag || Size !== Math.min(partSize, size - (PartNumber - 1) * partSize))
          error(422)
        return { number: PartNumber, etag: ETag }
      }).sort((a, b) => a.number - b.number)
    } catch (e) {
      if (!(e instanceof Error && e.name === 'NoSuchUpload')) throw e
      // A previous attempt may have completed Garage before its database commit.
      const head = await s3.send(new HeadObjectCommand({ Bucket, Key: upload.Key }), timeout())
      if (head.ContentLength !== size) error(422)
      return null
    }
  }
  async function ticket(upload: Upload, size: number): Promise<Ticket> {
    const done = await list(upload, size)
    const urls = []
    if (done)
      for (let number = 1; number <= Math.ceil(size / partSize); number++) {
        if (done.some((p) => p.number === number)) continue
        const command = new UploadPartCommand({
          Bucket,
          ...upload,
          PartNumber: number,
          ContentLength: Math.min(partSize, size - (number - 1) * partSize),
        })
        urls.push({ number, url: await getSignedUrl(signing, command, { expiresIn: 300 }) })
      }
    return { done: done ?? [], urls }
  }
  async function finish(upload: Upload, size: number, checksum: string) {
    const done = await list(upload, size)
    if (done) {
      if (done.length !== Math.ceil(size / partSize)) error(409)
      await s3.send(
        new CompleteMultipartUploadCommand({
          Bucket,
          ...upload,
          MultipartUpload: { Parts: done.map((p) => ({ PartNumber: p.number, ETag: p.etag })) },
        }),
        timeout(),
      )
    }
    const result = await s3.send(
      new GetObjectCommand({ Bucket, Key: upload.Key, Range: 'bytes=0-' + size }),
      timeout(),
    )
    const bytes = await result.Body!.transformToByteArray()
    if (bytes.length !== size || createHash('sha256').update(bytes).digest('hex') !== checksum)
      error(422)
    return bytes
  }
  async function cleanup(upload: Upload) {
    await s3.send(new AbortMultipartUploadCommand({ Bucket, ...upload }), timeout()).catch((e) => {
      if (e.name !== 'NoSuchUpload' && e.$metadata?.httpStatusCode !== 404) throw e
    })
    await s3.send(new DeleteObjectCommand({ Bucket, Key: upload.Key }), timeout())
  }
  return { start, ticket, finish, cleanup }
}

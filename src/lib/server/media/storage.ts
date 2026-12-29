import { archiveMedia } from './history'
import { accessSync, constants } from 'node:fs'
import {
  S3Client,
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3'
import { readFile } from 'node:fs/promises'
import { placeholderIcon } from '../../profile'
import { multipart } from './multipart'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import type { webConfig } from '../config'
import type { z } from 'zod'
import { error } from '@sveltejs/kit'
const widths = [480, 1200]
export function storage(config: z.infer<typeof webConfig>) {
  const history = config.KH_STAGE === 'production' ? '/media/objects' : null
  if (history) accessSync(history, constants.W_OK)
  function bucket(scope: 'PRIVATE' | 'STAGED' | 'PUBLIC') {
    const client = new S3Client({
      region: 'garage',
      endpoint: config.S3_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: config[`S3_${scope}_KEY`],
        secretAccessKey: config[`S3_${scope}_SECRET`],
      },
    })
    const Bucket = 'kh-' + scope.toLowerCase()
    return {
      async erase(Key: string) {
        await client.send(new DeleteObjectCommand({ Bucket, Key }), {
          abortSignal: AbortSignal.timeout(10000),
        })
      },
      async write(Key: string, Body: Uint8Array) {
        if (history) await archiveMedia(history, Bucket, Key, Body)
        await client.send(
          new PutObjectCommand({
            Bucket,
            Key,
            Body,
            ContentType: scope === 'PRIVATE' ? 'application/octet-stream' : 'image/webp',
          }),
          { abortSignal: AbortSignal.timeout(10000) },
        )
      },
      async stream(Key: string, Range?: string) {
        const { Body } = await client.send(new GetObjectCommand({ Bucket, Key, Range }))
        return Body!.transformToWebStream()
      },
      async read(Key: string) {
        const response = await client.send(new GetObjectCommand({ Bucket, Key }), {
          abortSignal: AbortSignal.timeout(10000),
        })
        return response.Body!.transformToByteArray()
      },
    }
  }
  const originals = bucket('PRIVATE'),
    stage = bucket('STAGED'),
    published = bucket('PUBLIC')
  return {
    multipart: multipart(config),
    async uploadVideo(file: File, id: string = crypto.randomUUID()) {
      if (file.size > 8 * 1024 * 1024) error(413)
      const input = Buffer.from(await file.arrayBuffer())
      if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid asset ID')
      await originals.write(id, input)
      return { id, checksum: createHash('sha256').update(input).digest('hex') }
    },
    original: originals.read,
    videoSource: originals.read,
    async eraseClip(id: string) {
      await originals.erase(id + '/playback')
      await stage.erase(id + '/poster')
    },
    async storeClip(id: string, clip: Buffer, poster: Buffer) {
      await originals.write(id + '/playback', clip)
      await stage.write(id + '/poster', poster)
    },
    poster: (id: string) => stage.read(id + '/poster'),
    clip: (id: string, range?: string) => originals.stream(id + '/playback', range),
    async placeholder() {
      const icon = await readFile('build/client' + placeholderIcon).catch(() =>
        readFile('static' + placeholderIcon),
      )
      const image = await sharp(icon)
        .resize(300, 300)
        .extend({ top: 210, bottom: 210, left: 210, right: 210, background: '#edf1e8' })
        .flatten({ background: '#edf1e8' })
        .png()
        .toBuffer()
      return this.prepare(new File([new Uint8Array(image)], 'katzenherz.png'))
    },
    async prepare(file: File, id: string = crypto.randomUUID()) {
      if (file.size > 8 * 1024 * 1024) error(413)
      const input = Buffer.from(await file.arrayBuffer())
      if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid asset ID')
      const variants = await resize(input).catch(() =>
        error(422, 'JPEG, PNG oder WebP erforderlich'),
      )
      await originals.write(id, input)
      for (const [i, data] of variants.entries()) await stage.write(id + '/' + widths[i], data)
      return { id, checksum: createHash('sha256').update(input).digest('hex') }
    },
    async copyPublic(revision: string) {
      const id = crypto.randomUUID()
      for (const width of widths)
        await stage.write(id + '/' + width, await published.read(revision + '/' + width))
      return id
    },
    async erasePhoto(operation: string) {
      const match = /^(asset|public):([a-f0-9-]{36})(\/[1-4])?$/.exec(operation)
      if (!match || (match[1] === 'asset' && match[3])) throw Error('Invalid photo removal')
      const key = match[2] + (match[3] ?? '')
      const source = match[1] === 'asset' ? stage : published
      if (source === stage) await originals.erase(key)
      for (const width of widths) await source.erase(key + '/' + width)
    },
    async release(id: string, revision: string) {
      for (const width of widths)
        await published.write(revision + '/' + width, await stage.read(id + '/' + width))
    },
    async read(id: string, width: number, preview: boolean) {
      if (!widths.includes(width)) error(404)
      return (preview ? stage : published).read(id + '/' + width)
    },
  }
}
async function resize(input: Buffer) {
  const image = sharp(input, { limitInputPixels: 30000000, failOn: 'warning' })
  const meta = await image.metadata()
  if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages ?? 1) > 1) throw Error()
  const variants = []
  for (const width of widths)
    variants.push(
      await image
        .clone()
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer(),
    )
  return variants
}

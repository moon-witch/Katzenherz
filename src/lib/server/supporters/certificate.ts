import { PDFDocument, PDFDict, PDFName, PDFArray, PDFStream, type PDFObject } from 'pdf-lib'

// Keep the original file (including signatures), but reject encrypted files,
// scripts, external launches and embedded attachments.
export async function certificatePdf(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024) return
  const bytes = Buffer.from(await file.arrayBuffer())
  if (
    !bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) ||
    !bytes.subarray(-1024).toString('latin1').trimEnd().endsWith('%%EOF')
  )
    return
  try {
    const doc = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false })
    if (!doc.getPageCount()) return
    const blocked = new Set([
      'JS',
      'JavaScript',
      'Launch',
      'EmbeddedFiles',
      'EmbeddedFile',
      'RichMedia',
      'XFA',
      'SubmitForm',
      'ImportData',
      'GoToR',
    ])
    // Indirect objects are enumerated once. Inspect their inline dictionaries too.
    function unsafe(obj: PDFObject): boolean {
      if (obj instanceof PDFName) return blocked.has(obj.decodeText())
      if (obj instanceof PDFArray) return obj.asArray().some(unsafe)
      if (obj instanceof PDFStream) return unsafe(obj.dict)
      if (obj instanceof PDFDict)
        return obj.entries().some(([key, value]) => unsafe(key) || unsafe(value))
      return false
    }
    if (doc.context.enumerateIndirectObjects().some(([, obj]) => unsafe(obj))) return
    return bytes
  } catch {
    return
  }
}

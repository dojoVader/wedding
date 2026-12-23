/** The uploaded file as multer gives it (kept in memory, at most 1 MB). */
export interface UploadedProof {
  buffer: Buffer
  size: number
  originalname: string
  mimetype: string
}

/**
 * Works out the file type from its first bytes rather than trusting the name or the
 * browser, so only real JPG, PNG and PDF files are kept.
 */
export function detectProofType(buf: Buffer): { ext: string; type: string } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: 'png', type: 'image/png' }
  if (buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-') return { ext: 'pdf', type: 'application/pdf' }
  return null
}

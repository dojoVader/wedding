// Prepares a guest's photo in the browser: a full-size JPEG that is quick to send on
// mobile data, and a small one for the admin album. Redrawing it also turns it the right
// way up and drops hidden details such as where it was taken.
const FULL = 3000 // longest side, in pixels: enough for a large print
const THUMB = 600

export async function preparePhoto(file) {
  const image = await createImageBitmap(file) // throws if the browser can't read the file
  try {
    const full = draw(image, FULL)
    const thumb = draw(full, THUMB)
    return { photo: await toJpeg(full, 0.88), thumb: await toJpeg(thumb, 0.8) }
  } finally {
    image.close()
  }
}

function draw(source, longest) {
  const scale = Math.min(1, longest / Math.max(source.width, source.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(source.width * scale))
  canvas.height = Math.max(1, Math.round(source.height * scale))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff' // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}

function toJpeg(canvas, quality) {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not make a JPEG'))), 'image/jpeg', quality),
  )
}

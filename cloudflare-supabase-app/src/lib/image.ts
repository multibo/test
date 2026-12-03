/**
 * Browser-side photo shrinking before upload: phone camera photos are often 4–12 MB (or HEIC on iPhones), which is
 * slow to send and can't be read by the AI models. This redraws the photo as a JPEG no wider/taller than `max` px.
 * Falls back to the original file when the browser can't decode it.
 */
export async function shrinkImage(file: File, max = 1600, quality = 0.85): Promise<File> {
  if (typeof createImageBitmap !== 'function' || !file.type.startsWith('image/')) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    if (scale === 1 && /^image\/(jpeg|png|webp)$/.test(file.type) && file.size < 3 * 1024 * 1024) {
      bmp.close()
      return file
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality))
    if (!blob) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}

// Browsers can't open every picture. Photos from an iPhone (HEIC) and scans (TIFF) get their own reader,
// which is only downloaded when someone adds one.
const photo = { ending: /\.hei[cf]s?$/i, type: /^image\/hei[cf]/ }
const scan = { ending: /\.tiff?$/i, type: /^image\/tiff/ }

const isLike = ({ name, type }: File, kind: typeof photo) =>
  kind.type.test(type) || kind.ending.test(name)

export const isPicture = (file: File) =>
  isLike(file, photo) ||
  isLike(file, scan) ||
  (file.type.startsWith('image/') && file.type !== 'image/svg+xml')

async function openPhoto(file: File) {
  const { heicTo } = await import('heic-to/csp')
  return heicTo({ blob: file, type: 'bitmap' })
}

async function openScan(file: File) {
  const { default: UTIF } = await import('utif2')
  const bytes = await file.arrayBuffer()
  const [page] = UTIF.decode(bytes)
  if (!page) return undefined
  UTIF.decodeImage(bytes, page)
  const colors = new Uint8ClampedArray(UTIF.toRGBA8(page))
  return createImageBitmap(new ImageData(colors, page.width, page.height))
}

export async function openPicture(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => undefined)
  if (bitmap) return bitmap
  const open = isLike(file, photo) ? openPhoto : isLike(file, scan) ? openScan : undefined
  return open?.(file).catch(() => undefined)
}

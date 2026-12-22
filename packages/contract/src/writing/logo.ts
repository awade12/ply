// The browser checks the file someone picks, then sends every logo as a PNG of exactly logoSize.
// The server only accepts that, so a logo has the same shape and sharpness everywhere.
export const logoTypes = ['image/png', 'image/jpeg', 'image/webp'] as const
export const logoSize = 256
export const maxLogoFileBytes = 2 * 1024 * 1024
export const maxLogoBytes = 512 * 1024

const pngStart = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]
const headerBytes = 33

export function isLogo(bytes: Uint8Array) {
  if (bytes.length < headerBytes) return false
  if (pngStart.some((byte, place) => bytes[place] !== byte)) return false
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  return header.getUint32(16) === logoSize && header.getUint32(20) === logoSize
}

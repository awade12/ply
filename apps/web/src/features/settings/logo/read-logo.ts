// Checks a chosen file against the rules, then redraws it as the small PNG that is saved.
import { logoSize, logoTypes, maxLogoFileBytes } from '@tracker/contract'

export type LogoRule = 'file' | 'square' | 'filled' | 'clear'
export type LogoProblems = Partial<Record<LogoRule, string>>
export type LogoDraft = { file: Blob; source: string }

const solidAlpha = 250
const smallestContrast = 40

function findFileProblem({ type, size }: File) {
  if (!logoTypes.some((known) => known === type)) return 'This is another kind of file'
  if (size > maxLogoFileBytes) {
    return `This one is ${(Math.ceil((size / 1024 / 1024) * 10) / 10).toFixed(1)} MB`
  }
}

function findPixelProblems({ data }: ImageData): LogoProblems {
  const darkest = [255, 255, 255]
  const lightest = [0, 0, 0]
  for (let start = 0; start < data.length; start += 4) {
    if ((data[start + 3] ?? 0) < solidAlpha) return { filled: 'This one has see-through parts' }
    for (const channel of [0, 1, 2]) {
      const value = data[start + channel] ?? 0
      darkest[channel] = Math.min(darkest[channel] ?? value, value)
      lightest[channel] = Math.max(lightest[channel] ?? value, value)
    }
  }
  const contrast = Math.max(...lightest.map((value, channel) => value - (darkest[channel] ?? 0)))
  return contrast < smallestContrast ? { clear: 'This one is almost a single color' } : {}
}

export async function readLogo(
  chosen: File,
): Promise<{ draft: LogoDraft } | { problems: LogoProblems }> {
  const fileProblem = findFileProblem(chosen)
  if (fileProblem) return { problems: { file: fileProblem } }

  const picture = await createImageBitmap(chosen).catch(() => undefined)
  if (!picture) return { problems: { file: 'This file can’t be opened' } }
  const { width, height } = picture
  if (width !== height || width < logoSize) {
    return { problems: { square: `This one is ${width} × ${height}` } }
  }

  const canvas = document.createElement('canvas')
  canvas.width = logoSize
  canvas.height = logoSize
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Your browser can’t read pictures. Try another one.')
  context.imageSmoothingQuality = 'high'
  context.drawImage(picture, 0, 0, logoSize, logoSize)
  picture.close()

  const problems = findPixelProblems(context.getImageData(0, 0, logoSize, logoSize))
  if (Object.keys(problems).length > 0) return { problems }
  const file = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!file) throw new Error('This logo could not be prepared. Try again.')
  return { draft: { file, source: canvas.toDataURL('image/png') } }
}

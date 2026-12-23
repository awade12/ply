// Claude can't watch a video, so it gets one picture with nine moments from it, each with its time.
// The video is read in the browser and never sent, so it can be any size.
const across = 3
const count = across * across
const longestSide = 2000
const patience = 15_000

export const isVideo = ({ name, type }: File) =>
  type.startsWith('video/') || /\.(mp4|m4v|mov|webm)$/i.test(name)

const writeTime = (seconds: number) => {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

function waitFor(video: HTMLVideoElement, event: 'loadeddata' | 'seeked', start: () => void) {
  return new Promise<void>((resolve, reject) => {
    const stop = new AbortController()
    const timer = setTimeout(() => finish(reject), patience)
    const finish = (then: () => void) => {
      clearTimeout(timer)
      stop.abort()
      then()
    }
    video.addEventListener(event, () => finish(resolve), stop)
    video.addEventListener('error', () => finish(reject), stop)
    start()
  })
}

const seek = (video: HTMLVideoElement, time: number) =>
  waitFor(video, 'seeked', () => {
    video.currentTime = time
  })

async function measureLength(video: HTMLVideoElement) {
  if (Number.isFinite(video.duration)) return video.duration
  await seek(video, Number.MAX_SAFE_INTEGER)
  return video.currentTime
}

async function drawSheet(video: HTMLVideoElement, length: number) {
  const { videoWidth, videoHeight } = video
  const scale = Math.min(1, longestSide / across / Math.max(videoWidth, videoHeight))
  const [width, height] = [Math.round(videoWidth * scale), Math.round(videoHeight * scale)]
  const canvas = document.createElement('canvas')
  canvas.width = width * across
  canvas.height = height * across
  const context = canvas.getContext('2d')
  if (!context || width === 0 || height === 0) return null
  context.font = '600 20px sans-serif'
  context.textBaseline = 'top'
  for (let index = 0; index < count; index += 1) {
    const time = ((index + 0.5) / count) * length
    await seek(video, time)
    const [x, y] = [(index % across) * width, Math.floor(index / across) * height]
    context.drawImage(video, x, y, width, height)
    const label = writeTime(time)
    context.fillStyle = 'black'
    context.fillRect(x, y, context.measureText(label).width + 16, 32)
    context.fillStyle = 'white'
    context.fillText(label, x + 8, y + 7)
  }
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
}

export async function drawStills(file: File) {
  const address = URL.createObjectURL(file)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  try {
    await waitFor(video, 'loadeddata', () => {
      video.src = address
    })
    const length = await measureLength(video)
    const picture = await drawSheet(video, length)
    if (!picture) return undefined
    return { picture, about: `${count} stills from a ${writeTime(length)} video, no sound` }
  } catch {
    return undefined
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(address)
  }
}

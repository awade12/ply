import type { TurnNews } from '@tracker/contract'

const start = 'data: {'

export async function* readNews(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let waiting = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    const lines = (waiting + decoder.decode(value, { stream: true })).split('\n')
    waiting = lines.pop() ?? ''
    for (const line of lines) {
      if (line.startsWith(start)) yield JSON.parse(line.slice(start.length - 1)) as TurnNews
    }
  }
}

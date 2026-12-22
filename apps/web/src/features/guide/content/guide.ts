import parts from '../../../../../../docs/contents.json'
import { pointLinks, readGuide, swapAddress } from './read-guide.ts'

const docsFolder = '../../../../../../docs/'
const files = import.meta.glob<string>('../../../../../../docs/*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export const guidePages = readGuide(parts, (path) => files[docsFolder + path])
export const guideParts = parts.map(({ title }) => ({
  title,
  pages: guidePages.filter(({ part }) => part === title),
}))

export const findPage = (name: string) => guidePages.find((page) => page.name === name)

export const showText = (text: string) => pointLinks(swapAddress(text, window.location.origin))

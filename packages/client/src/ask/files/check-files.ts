// Files for the Ply agent travel as text, which makes them a third longer than they are.
import { type ChatFile, maxChatFileBytes, maxChatFiles } from '@tracker/contract'

const maxDataLength = Math.floor((maxChatFileBytes * 4) / 3)

export const filesTooLarge = 'Files can be up to 30 MB together'

export function checkFiles(files: ChatFile[], added: ChatFile) {
  if (files.length >= maxChatFiles) {
    throw new Error(`You can add up to ${maxChatFiles} files at a time`)
  }
  const length = files.reduce((sum, { data }) => sum + data.length, added.data.length)
  if (length > maxDataLength) throw new Error(filesTooLarge)
}

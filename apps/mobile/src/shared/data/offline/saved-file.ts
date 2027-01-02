// A file is written next to the old one and then takes its place, so closing the app halfway never leaves half a file.
import { Directory, File, Paths } from 'expo-file-system'

export type SavedFile = { read: () => unknown; write: (value: unknown) => void; erase: () => void }

const nameOf = (...parts: string[]) => parts.join('-').replace(/[^a-z0-9]+/gi, '-')

export const findReadingFolder = () => new Directory(Paths.cache, 'reading')

export const findWaitingFolder = (address: string, userId: string) =>
  new Directory(Paths.document, 'waiting', nameOf(address, userId))

export function openFile(folder: Directory, name: string): SavedFile {
  const fileName = `${nameOf(name)}.json`
  return {
    read() {
      const file = new File(folder, fileName)
      try {
        return file.exists ? JSON.parse(file.textSync()) : undefined
      } catch {
        return undefined
      }
    },
    write(value) {
      folder.create({ idempotent: true, intermediates: true })
      const next = new File(folder, `${fileName}.new`)
      next.writeSync(JSON.stringify(value))
      next.moveSync(new File(folder, fileName), { overwrite: true })
    },
    erase() {
      const file = new File(folder, fileName)
      if (file.exists) file.delete()
    },
  }
}

export function eraseFolder(folder: Directory) {
  if (folder.exists) folder.delete()
}

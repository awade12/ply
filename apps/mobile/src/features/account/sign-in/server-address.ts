// People type an address the way they say it, so the rest is filled in. Only a server at home may go without https.
import { createClient, readJson } from '@tracker/client'

const longestWait = 10_000

const number = String.raw`\d{1,3}`
const homes = [
  'localhost',
  String.raw`[a-z0-9-]+\.local`,
  String.raw`(127|10)\.${number}\.${number}\.${number}`,
  String.raw`192\.168\.${number}\.${number}`,
  String.raw`172\.(1[6-9]|2\d|3[01])\.${number}\.${number}`,
]
const home = new RegExp(`^(${homes.join('|')})$`, 'i')
const website = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i

export function readAddress(typed: string) {
  const text = typed.trim()
  const typedScheme = text.match(/^https?(?=:\/\/)/i)?.[0].toLowerCase()
  const rest = text.replace(/^https?:\/\//i, '')
  const host = rest.split(/[/:?#]/)[0] ?? ''
  const isAtHome = home.test(host)
  if (!isAtHome && !website.test(host)) return undefined
  const scheme = isAtHome ? (typedScheme ?? 'http') : 'https'
  try {
    return new URL(`${scheme}://${rest}`).origin
  } catch {
    return undefined
  }
}

export async function checkServer(address: string) {
  const patience = new AbortController()
  const timer = setTimeout(() => patience.abort(), longestWait)
  const client = createClient(address, { init: { signal: patience.signal } })
  const options = await readJson(client['sign-in-options'].$get())
    .catch(() => {
      throw new Error("There's no Ply at that address.")
    })
    .finally(() => clearTimeout(timer))
  if (!options.phoneApp) throw new Error('This Ply is too old for the app. Update it first.')
}

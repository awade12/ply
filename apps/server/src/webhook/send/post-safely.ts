// Webhooks go wherever someone typed, so by default they can't reach the server's own network.
// The address is checked at the moment of connecting, so a name can't pass the check and then point elsewhere.
import { lookup as findAddress } from 'node:dns'
import { request as requestHttp } from 'node:http'
import { request as requestHttps } from 'node:https'
import { BlockList, isIP, type LookupFunction } from 'node:net'

const maxMilliseconds = 10_000

const privateRanges: [string, number][] = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
]
const publicRange = { start: '2000::', bits: 3 }
const disguisedRanges: [string, number][] = [
  ['2001::', 32],
  ['2002::', 16],
]

const privateOnes = new BlockList()
for (const [start, bits] of privateRanges) privateOnes.addSubnet(start, bits, 'ipv4')
const publicOnes = new BlockList()
publicOnes.addSubnet(publicRange.start, publicRange.bits, 'ipv6')
const disguisedOnes = new BlockList()
for (const [start, bits] of disguisedRanges) disguisedOnes.addSubnet(start, bits, 'ipv6')

export function isPublicAddress(address: string) {
  if (isIP(address) === 4) return !privateOnes.check(address, 'ipv4')
  return publicOnes.check(address, 'ipv6') && !disguisedOnes.check(address, 'ipv6')
}

export class SendProblem extends Error {}

const refusePrivate = () => new SendProblem('This address is inside a private network')

const lookupPublic: LookupFunction = (hostname, options, callback) => {
  findAddress(hostname, { ...options, all: true }, (error, found) => {
    if (error) return callback(error, [])
    if (!found.every(({ address }) => isPublicAddress(address))) {
      return callback(refusePrivate(), [])
    }
    const [first] = found
    if (options.all || !first) return callback(null, found)
    callback(null, first.address, first.family)
  })
}

const problemsByCode = new Map([
  ['ENOTFOUND', 'This address was not found'],
  ['EAI_AGAIN', 'This address was not found'],
  ['ECONNREFUSED', 'Nothing answers at this address'],
  ['ECONNRESET', 'The connection was cut off'],
])

function describeProblem(error: Error) {
  if (error instanceof SendProblem) return error
  if (error.name === 'AbortError' || error.name === 'TimeoutError') {
    return new SendProblem(`No answer within ${maxMilliseconds / 1000} seconds`)
  }
  const code = 'code' in error ? String(error.code) : ''
  return new SendProblem(problemsByCode.get(code) ?? 'The connection failed')
}

type Post = { url: string; body: string; headers: Record<string, string> }

export function postSafely({ url, body, headers }: Post, canReachPrivate: boolean) {
  const target = new URL(url)
  const host = target.hostname.replace(/^\[|\]$/g, '')
  if (!canReachPrivate) {
    if (target.protocol !== 'https:') {
      return Promise.reject(new SendProblem('Use an address that starts with https://'))
    }
    if (isIP(host) && !isPublicAddress(host)) return Promise.reject(refusePrivate())
  }
  const send = target.protocol === 'https:' ? requestHttps : requestHttp
  return new Promise<number>((resolve, reject) => {
    const request = send(
      target,
      {
        method: 'POST',
        agent: false,
        signal: AbortSignal.timeout(maxMilliseconds),
        lookup: canReachPrivate ? undefined : lookupPublic,
        headers: {
          ...headers,
          'content-type': 'application/json',
          'content-length': Buffer.byteLength(body),
          'user-agent': 'Ply-Webhooks/1',
        },
      },
      (response) => {
        resolve(response.statusCode ?? 0)
        response.destroy()
      },
    )
    request.on('error', (error) => reject(describeProblem(error)))
    request.end(body)
  })
}

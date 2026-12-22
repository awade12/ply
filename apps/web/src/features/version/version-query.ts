// The version this page opened with stays the same until it's refreshed. The latest one is read again
// now and then, and whenever live updates reconnect, which is what happens when Ply restarts.
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'

const checkMilliseconds = 10 * 60_000

const versionFile = z.object({ version: z.string(), build: z.string(), builtAt: z.iso.datetime() })

async function loadVersion() {
  const response = await fetch('/version.json', { cache: 'no-cache' })
  return versionFile.parse(await response.json())
}

export const openedVersionQuery = queryOptions({
  queryKey: ['opened-version'],
  queryFn: loadVersion,
  staleTime: 'static',
  gcTime: Number.POSITIVE_INFINITY,
  retry: false,
})

export const latestVersionQuery = queryOptions({
  queryKey: ['latest-version'],
  queryFn: loadVersion,
  refetchInterval: checkMilliseconds,
  refetchOnWindowFocus: true,
  retry: false,
})

export const findChanges = (version: string) =>
  `https://github.com/awade12/ply/blob/main/changelog/${version}.md`

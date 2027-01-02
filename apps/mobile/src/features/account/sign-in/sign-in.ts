// The browser signs in and hands back a code that works once, and only together with the secret kept here.
import { createClient, readJson } from '@tracker/client'
import { phoneScheme } from '@tracker/contract'
import {
  CryptoDigestAlgorithm,
  CryptoEncoding,
  digestStringAsync,
  getRandomBytes,
} from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { openAuthSessionAsync } from 'expo-web-browser'
import { z } from 'zod'

const secretBytes = 32
const storageKey = 'sign-in'
const startedSignIn = z.object({ address: z.url(), verifier: z.string() })

const makeSafe = (base64: string) =>
  base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

const createSecret = () => makeSafe(btoa(String.fromCharCode(...getRandomBytes(secretBytes))))

const hashSecret = async (secret: string) =>
  makeSafe(
    await digestStringAsync(CryptoDigestAlgorithm.SHA256, secret, {
      encoding: CryptoEncoding.BASE64,
    }),
  )

export async function signIn(address: string) {
  const verifier = createSecret()
  SecureStore.setItem(storageKey, JSON.stringify({ address, verifier }))
  const page = `${address}/phone?phone=${await hashSecret(verifier)}`
  const result = await openAuthSessionAsync(page, `${phoneScheme}://signed-in`)
  if (result.type !== 'success') return undefined
  return finishSignIn(new URL(result.url).searchParams.get('code'))
}

export async function finishSignIn(code?: string | null) {
  const saved = SecureStore.getItem(storageKey)
  if (!code || !saved) throw new Error('Signing in did not finish. Try again.')
  await SecureStore.deleteItemAsync(storageKey)
  const { address, verifier } = startedSignIn.parse(JSON.parse(saved))
  const { token } = await readJson(
    createClient(address).phone.sessions.$post({ json: { code, verifier } }),
  )
  return { address, token }
}

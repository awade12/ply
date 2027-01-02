import { readJson } from '@tracker/client'
import { api } from '../../shared/api/client.ts'

const workerPath = '/notifications.js'
const route = api.notifications.devices

export const canPush = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export async function findSubscription() {
  if (!canPush()) return null
  const worker = await navigator.serviceWorker.getRegistration('/')
  return (await worker?.pushManager.getSubscription()) ?? null
}

export function usesKey(subscription: PushSubscription, publicKey: string) {
  const bytes = new Uint8Array(subscription.options.applicationServerKey ?? [])
  const text = btoa(String.fromCharCode(...bytes))
  return text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '') === publicKey
}

async function subscribe(publicKey: string) {
  const old = await findSubscription()
  if (old && usesKey(old, publicKey)) return old
  await old?.unsubscribe()
  await navigator.serviceWorker.register(workerPath)
  const worker = await navigator.serviceWorker.ready
  return worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
}

export async function turnOnDevice(publicKey: string) {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Your browser is blocking notifications. Allow them for this site first.')
  }
  const subscription = await subscribe(publicKey).catch(() => {
    throw new Error("This browser can't get notifications. Try Chrome, Edge, Firefox or Safari.")
  })
  const { endpoint, keys } = subscription.toJSON()
  await readJson(
    route.$post({
      json: {
        endpoint: endpoint ?? '',
        keys: { p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '' },
      },
    }),
  )
}

export async function turnOffDevice() {
  const subscription = await findSubscription()
  if (!subscription) return
  await readJson(route.forget.$post({ json: { endpoint: subscription.endpoint } }))
  await subscription.unsubscribe()
}

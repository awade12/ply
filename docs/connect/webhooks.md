# Webhooks

Ply tells your other tools the moment something changes, so they don't have to keep asking.

## Add a webhook

An owner or admin adds one in Settings, under Connections: give the address, and choose what to hear about. It hears about the whole workspace.

Ply sends a `POST` with JSON:

```json
{
  "id": "0b2f6c1e-7f0d-4a53-9a43-2f3f3f1f7a10",
  "type": "move.started",
  "createdAt": "2026-12-30T09:00:00.000Z",
  "text": "It’s Theo’s move on APP-21: Check the backup. Next: It failed last night",
  "actor": { "id": "…", "name": "Sana" },
  "through": "Night script",
  "data": { "issue": { "key": "APP-21", "title": "Check the backup" } }
}
```

`text` is ready to post in a chat. `issue`, `project`, `cycle` and `comment` in `data` have the same fields as in the [API](api.md), shortened here.

## What you can hear about

| Type               | When                                                                       |
| ------------------ | -------------------------------------------------------------------------- |
| `move.started`     | It became someone’s move, because they got the issue or it stopped waiting |
| `issue.created`    | Someone created an issue                                                   |
| `issue.updated`    | Someone changed or passed an issue. `changed` lists the fields             |
| `issue.deleted`    | Someone deleted an issue. Only its `id` and `key` are sent                 |
| `issue.restored`   | Someone brought an issue back                                              |
| `comment.created`  | Someone commented on an issue                                              |
| `project.created`  | Someone created a project                                                  |
| `project.updated`  | Someone changed a project                                                  |
| `project.deleted`  | Someone deleted a project. Only its `id` and `name` are sent               |
| `project.restored` | Someone brought a project back                                             |
| `cycle.started`    | A team started a cycle                                                     |
| `cycle.finished`   | A team finished a cycle                                                    |
| `test`             | Someone pressed "Send a test" in Settings                                  |

Ignore types you don't know, because new ones can be added. Importing issues from Linear sends nothing.

## Answer quickly

Answer with any 2xx status within 10 seconds, and do slow work afterwards. Redirects aren't followed. If it doesn't arrive, Ply tries 7 more times over about a day: after 30 seconds, 1 minute, 5 minutes, 30 minutes, 2 hours, 6 hours and 12 hours. If nothing arrives in all that time, the webhook is turned off and Settings says so. Answering with 410 turns it off at once.

- **The same message can come twice.** Its `id` stays the same, so remember the ones you handled.
- **Messages can come out of order.** Each one shows how things were when it was sent, so compare `updatedAt`.

## Check that it came from Ply

Anyone can send something to your address, so check the signature. Ply follows [Standard Webhooks](https://www.standardwebhooks.com), which has ready-made libraries for most languages. In Node, without a library:

```js
import { createHmac, timingSafeEqual } from 'node:crypto'

function isFromPly(headers, body, secret) {
  const id = headers['webhook-id']
  const seconds = headers['webhook-timestamp']
  const isRecent = Math.abs(Date.now() / 1000 - Number(seconds)) < 300
  const key = Buffer.from(secret.replace('whsec_', ''), 'base64')
  const expected = `v1,${createHmac('sha256', key).update(`${id}.${seconds}.${body}`).digest('base64')}`
  const received = String(headers['webhook-signature'])
  return (
    isRecent &&
    received.length === expected.length &&
    timingSafeEqual(Buffer.from(received), Buffer.from(expected))
  )
}
```

Use the body exactly as it arrived, before reading it as JSON. The secret is in the webhook's window in Settings.

## Your own network

On a hosted Ply, webhooks only go to public `https://` addresses, so nobody can use them to reach things inside your network. To send to a tool on the same server, like n8n, set `WEBHOOKS_CAN_REACH_PRIVATE=true`. Every owner and admin can then reach it.

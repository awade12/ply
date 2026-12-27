# API

Use Ply from your own scripts and tools. New things get added, but nothing you rely on is removed. For Claude and other AI apps, [connect them](ai-apps.md) instead.

## Start

1. In Ply, open Settings, then Connections, and choose "Create a key".
2. Send the key with every request. These examples use `https://ply.example.com` as the address of your Ply.

```bash
curl https://ply.example.com/api/v1/teams -H "Authorization: Bearer $PLY_KEY"
```

3. Create an issue in one of those teams:

```bash
curl https://ply.example.com/api/v1/issues \
  -H "Authorization: Bearer $PLY_KEY" \
  -d '{"teamId": "'$TEAM_ID'", "title": "Check the backup"}'
```

4. Give someone the move, with a note. Their id is in `/people`:

```bash
curl https://ply.example.com/api/v1/issues/APP-21/pass \
  -H "Authorization: Bearer $PLY_KEY" \
  -d '{"holderId": "'$PERSON_ID'", "nextStep": "It failed last night"}'
```

The full reference is at [`/api/v1/openapi.json`](https://ply.example.com/api/v1/openapi.json), with every field and its limits. Tools like Postman can open it, and code generators can turn it into a client.

## Keys

A key works as you, in the workspace you made it in. History shows its name next to yours. Anyone who has it can do what you can here, so keep it secret and give each script its own. Don't put one in a web page. Removing a key in Settings stops it at once.

Keys only work on `/api/v1`. They can't make other keys, connect apps or manage agents.

## What to expect

- **Stable:** `/api/v1` can gain new endpoints and fields, but nothing in it is removed or changes meaning. Ignore fields you don't know. A change that breaks scripts would get a new address, `/api/v2`.
- **Formats:** Requests and answers are JSON. Days look like `2026-12-30`, and moments like `2026-12-30T09:00:00Z`. Descriptions, comments and docs are Markdown.
- **Changes:** `PATCH` only changes the fields you send. Send `null` to empty one. A field Ply doesn't know is refused, so a typo never passes silently.
- **Deleting:** A deletion answers with 204 and no content.

## Lists

Every list answers with `data` and `nextCursor`:

```json
{ "data": [], "nextCursor": null }
```

When `nextCursor` isn't null there is more. Ask again with `?cursor=` and that value. Issues and comments come 50 at a time, or up to 100 with `?limit=100`. New issues never shift a page you're reading.

## Request limit

Each key can make 300 requests a minute. `RateLimit-Remaining` says how many are left, and `RateLimit-Reset` how many seconds until it starts fresh. Over the limit you get a 429, and `Retry-After` says how many seconds to wait.

## When something goes wrong

```json
{
  "error": {
    "code": "invalid_input",
    "message": "title: Give the issue a title",
    "problems": [{ "field": "title", "message": "Give the issue a title" }]
  }
}
```

Use `code` in your script. `message` is for people and can change.

| Status | Code                | Meaning                                                     |
| ------ | ------------------- | ----------------------------------------------------------- |
| 400    | `invalid_input`     | Something you sent isn't valid. `problems` says what        |
| 401    | `invalid_key`       | The key is missing, wrong or removed                        |
| 403    | `not_allowed`       | Your role in the workspace doesn't allow this               |
| 404    | `not_found`         | It doesn't exist, or your key can't reach it                |
| 409    | `conflict`          | Something else got there first, like a newer doc version    |
| 413    | `too_large`         | A request can be up to 1 MB, and a file up to 100 MB        |
| 422    | `not_possible`      | It's valid, but can't be done, like a person who isn't here |
| 429    | `too_many_requests` | Wait as long as `Retry-After` says                          |
| 500    | `server_error`      | Something broke in Ply                                      |

If a request that creates something gets no answer, check whether it arrived before you send it again. Sending it twice creates two.

## Workspace

| Request               | What it does                                                                     |
| --------------------- | -------------------------------------------------------------------------------- |
| `GET /workspace`      | The workspace this key opens, and the person it works as                         |
| `GET /teams`          | Lists every team                                                                 |
| `GET /people`         | Lists the people and agents who can hold an issue                                |
| `GET /moves`          | What is your move, what will be, and what you are waiting on. Longest wait first |
| `GET /images/{image}` | Downloads a picture. In Markdown its address is /api/images/ and its id          |
| `GET /search`         | The best few issues by title or key, and docs by title or text                   |

## Issues

In an address, `{issue}` is an id or a key like `APP-21`.

| Request                        | What it does                                           |
| ------------------------------ | ------------------------------------------------------ |
| `GET /issues`                  | Lists issues, newest first                             |
| `POST /issues`                 | Creates an issue                                       |
| `GET /issues/{issue}`          | Reads one issue                                        |
| `PATCH /issues/{issue}`        | Changes the fields you send and leaves the rest        |
| `POST /issues/{issue}/pass`    | Passes the move to someone, or to no one with null     |
| `DELETE /issues/{issue}`       | Deletes an issue. It can be restored for 30 days       |
| `POST /issues/{issue}/restore` | Brings a deleted issue back. Needs its id, not its key |

Filter the list with `teamId`, `status`, `holderId`, `projectId`, `cycleId`, `parentId`, `labelId` and `updatedSince`. For example, your open work:

```
/api/v1/issues?holderId=me&status=todo,in-progress,in-review
```

- `status`: `backlog`, `todo`, `in-progress`, `in-review` or `done`
- `priority`: `none`, `low`, `medium`, `high` or `urgent`
- `holderId`: whose move it is. In a filter it can also be `me` or `none`. Change it by passing the issue

To create sub-issues in the same request, send `subIssues` in a `POST`: a list of up to 50, each with a `title` and, if you like, a `description`, `priority`, `holderId` and `labelIds`.

To put an issue on its team's roadmap, send `isOnRoadmap` in a `PATCH`. `roadmapTitle` is shown there instead of the title, and `roadmapText` is one line for the people who read it. Send `null` to clear either. If the team made its roadmap public, anyone can read them.

To make an issue come back, send `repeat` in a `PATCH`, or `null` to stop:

```json
{
  "repeat": {
    "every": "month",
    "nextOn": "2027-02-01",
    "holderId": null,
    "timeZone": "America/Chicago"
  }
}
```

- `every`: `weekday`, `week`, `two-weeks`, `month`, `quarter` or `year`
- `nextOn`: the day the next one is due, after today
- `daysEarly`: how many days before that it appears. Leave it out for the day itself

Send all of it each time, because `repeat` is replaced as a whole. When the next issue appears, `repeat` moves to it.

To keep a copy up to date, ask for `updatedSince` with the time of your last check. Deleted issues don't show up there.

## Comments

| Request                                       | What it does                                                   |
| --------------------------------------------- | -------------------------------------------------------------- |
| `GET /issues/{issue}/comments`                | Lists an issue’s comments, oldest first                        |
| `POST /issues/{issue}/comments`               | Adds a comment                                                 |
| `PATCH /comments/{comment}`                   | Changes one of your own comments                               |
| `DELETE /comments/{comment}`                  | Deletes one of your own comments. It can be restored for a day |
| `POST /comments/{comment}/restore`            | Brings back a comment you deleted                              |
| `POST /comments/{comment}/reactions`          | Reacts to a comment                                            |
| `DELETE /comments/{comment}/reactions/{name}` | Takes back your reaction                                       |

To react, send `{ "name": "heart" }`. The names are `thumbs-up`, `heart`, `party`, `laugh`, `eyes` and `thanks`. Every comment lists its `reactions` with who gave them. Reactions don't notify anyone or send a webhook.

To mention someone, write `[@Theo](person:their-id)`. They're told right away.

## Files

| Request                      | What it does                                                |
| ---------------------------- | ----------------------------------------------------------- |
| `GET /issues/{issue}/files`  | Lists the files on an issue, oldest first                   |
| `POST /issues/{issue}/files` | Adds a file. Send the file itself, and its name as `?name=` |
| `GET /files/{file}`          | Downloads a file                                            |
| `DELETE /files/{file}`       | Removes a file from its issue                               |

```bash
curl "https://ply.example.com/api/v1/issues/APP-21/files?name=report.pdf" \
  -H "Authorization: Bearer $PLY_KEY" \
  -H "Content-Type: application/pdf" \
  --data-binary @report.pdf
```

Whoever hosts Ply can choose another size limit than 100 MB. A download can start partway with a `Range` header.

## Projects

| Request                            | What it does                                      |
| ---------------------------------- | ------------------------------------------------- |
| `GET /projects`                    | Lists every project, newest first                 |
| `POST /projects`                   | Creates a project                                 |
| `GET /projects/{project}`          | Reads one project                                 |
| `PATCH /projects/{project}`        | Changes the fields you send and leaves the rest   |
| `DELETE /projects/{project}`       | Deletes a project. It can be restored for 30 days |
| `POST /projects/{project}/restore` | Brings a deleted project back                     |

## Docs

| Request                         | What it does                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------ |
| `GET /docs`                     | Lists the notes that belong to the whole workspace, last changed first         |
| `POST /docs`                    | Writes a new note that belongs to the whole workspace                          |
| `GET /projects/{project}/docs`  | Lists a project’s docs without their text, last changed first                  |
| `POST /projects/{project}/docs` | Writes a new doc                                                               |
| `GET /docs/{doc}`               | Reads a doc with its text                                                      |
| `PATCH /docs/{doc}`             | Changes a doc. Send the version you read, and a newer one is never overwritten |
| `DELETE /docs/{doc}`            | Deletes a doc and the notes inside it. They can be restored for 30 days        |
| `POST /docs/{doc}/restore`      | Brings a deleted doc back, with the notes that were deleted with it            |

A note that belongs to the whole workspace has `null` as its `projectId`. To move a doc, send another `projectId` to `PATCH /docs/{doc}`, or `null` for the whole workspace.

A workspace note can be inside another one: its `parentId` is the note around it, or `null` at the top level. To place a note, send `parentId`, `beforeId` or both to `PATCH /docs/{doc}`. `beforeId` is the note it should come before, and `null` puts it last. `icon` is the name of its icon, like `flag` or `book`, or `null`. New notes get one when you don't send it. Send `hasCover` to show or hide the cover above the title. Docs in a project are one list, so their `parentId` is always `null`.

A note with `isBoard` set to `true` is a board that people draw on. Its `text` is the words on it. You can change its title and place, but not its text, and it can't move into a project.

## Cycles

| Request                       | What it does                                                         |
| ----------------------------- | -------------------------------------------------------------------- |
| `GET /cycles`                 | Lists cycles, newest first. A team’s running cycle has no finishedAt |
| `POST /cycles`                | Starts a cycle for a team that has none running                      |
| `POST /cycles/{cycle}/finish` | Finishes a cycle and says what happens to its open issues            |

## Labels

| Request                  | What it does                                                        |
| ------------------------ | ------------------------------------------------------------------- |
| `GET /labels`            | Lists every label by name                                           |
| `POST /labels`           | Creates a label, or answers with the one that already has this name |
| `PATCH /labels/{label}`  | Renames or recolors a label                                         |
| `DELETE /labels/{label}` | Deletes a label for good and takes it off every issue               |

## Templates

| Request                        | What it does                                          |
| ------------------------------ | ----------------------------------------------------- |
| `GET /templates`               | Lists every template by name                          |
| `POST /templates`              | Creates a template for a team                         |
| `PATCH /templates/{template}`  | Renames a template, or replaces its issue             |
| `DELETE /templates/{template}` | Deletes a template for good. Issues made from it stay |

A template has a `name` and an `issue`. To start an issue from one, send its `issue` to `POST /issues` with a `teamId`, and change what you like first.

To hear about changes instead of asking for them, use [webhooks](webhooks.md).

import { chooseTeamCode, guessStatus, planImport, readLinearExport } from '@tracker/contract'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const file = `\uFEFF"ID","Team","Title","Description","Status","Priority","Project","Creator","Assignee","Labels","Created","Started","Completed","Canceled","Due Date","Parent issue"
"ENG-3","Eng","Deep","","Todo","No priority","","","","","2025-01-03T10:00:00.000Z","","","","","ENG-2"
"ENG-1","Eng","Say ""hi"", twice","One

- two, three","In QA","Urgent","Pay","sana@x.co","theo@x.co","Bug, Maps","Wed Jan 01 2025 10:00:00 GMT+0000 (GMT)","2025-01-02","","","2025-02-01",""
"ENG-2","Eng","Child","","Done","Low","Pay","","","bug","2025-01-02T10:00:00.000Z","","2025-01-05T09:00:00.000Z","","","ENG-1"
"ENG-4","Eng","Dropped","","Canceled","High","Old","","","","2025-01-04T10:00:00.000Z","","","2025-01-06","",""
`

function planFile(holderId: string | null = null) {
  const source = readLinearExport(file)
  return planImport(source, {
    readStatus: (name) =>
      guessStatus(
        name,
        source.filter(({ statusName }) => statusName === name),
      ),
    readPerson: (person) => (person === 'theo@x.co' ? holderId : null),
  })
}

it('reads a Linear export and plans what comes along', () => {
  const { issues, projects, labelNames } = planFile('theo')
  expect(issues.map(({ key, parentKey, status }) => [key, parentKey, status])).toEqual([
    ['ENG-1', null, 'in-review'],
    ['ENG-2', 'ENG-1', 'done'],
    ['ENG-3', 'ENG-1', 'todo'],
  ])
  expect(issues[0]).toMatchObject({
    title: 'Say "hi", twice',
    description: 'One\n\n- two, three',
    priority: 'urgent',
    holderId: 'theo',
    dueOn: '2025-02-01',
    createdAt: '2025-01-01T10:00:00.000Z',
  })
  expect(projects).toEqual([{ name: 'Pay', status: 'in-progress' }])
  expect(labelNames).toEqual(['Bug', 'Maps', 'bug'])
  expect(() => readLinearExport('Name,Email\nSana,x')).toThrow('isn’t an issue export')
})

it('ignores parents that go in circles', () => {
  const circle = 'ID,Title,Status,Parent issue\nA-1,One,Todo,A-2\nA-2,Two,Todo,A-1\n'
  const plan = planImport(readLinearExport(circle), {
    readStatus: () => 'todo',
    readPerson: () => null,
  })
  expect(plan.issues).toHaveLength(2)
})

it('brings issues in once, with their labels, project, parent and dates', async () => {
  const { send, team, addPerson, createIssue, readIssue } = await startTeam(app)
  const theo = await addPerson('Theo')
  await createIssue({ title: 'Already here' })
  await send(`/workspaces/${(await send('/workspaces')).body[0].id}/labels`, {
    name: 'BUG',
    color: 'teal',
  })
  const { issues, projects } = planFile(theo.id)
  const path = `/teams/${team.id}/import`
  const first = await send(path, { projects, issues: issues.slice(0, 1) })
  expect(first).toEqual({ status: 201, body: { createdKeys: ['ENG-1'], skippedCount: 0 } })
  expect((await send(path, { projects, issues })).body).toEqual({
    createdKeys: ['ENG-2', 'ENG-3'],
    skippedCount: 1,
  })

  const parent = await readIssue(2)
  expect(parent.issue).toMatchObject({
    holderId: theo.id,
    passerId: null,
    importedFrom: 'ENG-1',
    createdAt: '2025-01-01T10:00:00.000Z',
  })
  expect(parent.issue.labelIds).toHaveLength(2)
  expect(parent.subIssues.map(({ number }: { number: number }) => number)).toEqual([3, 4])
  expect(parent.events).toMatchObject([{ kind: 'issue-imported', detail: { from: 'ENG-1' } }])
  expect((await readIssue(3)).issue.finishedAt).toBe('2025-01-05T09:00:00.000Z')
  const [workspace] = (await send('/workspaces')).body
  expect(workspace.labels.map(({ name }: { name: string }) => name).sort()).toEqual(['BUG', 'Maps'])
  expect((await createIssue({ title: 'After' })).number).toBe(5)
})

it('refuses outsiders and people who are not in the workspace', async () => {
  const { send, team } = await startTeam(app)
  const outsider = await startTeam(app)
  const path = `/teams/${team.id}/import`
  expect((await outsider.send(path, { projects: [], issues: planFile().issues })).status).toBe(404)
  expect((await send(path, { projects: [], issues: planFile('stranger').issues })).status).toBe(422)
})

async function startSplit() {
  const { send } = await startTeam(app)
  const [{ id: organizationId }] = (await send('/workspaces')).body
  const addTeam = async (name: string, code: string) =>
    (await send('/teams', { organizationId, name, code })).body as { id: string }
  const readWorkspace = async () => ({
    organizationId: organizationId as string,
    web: await addTeam('Web', 'WEB'),
    app: await addTeam('Phone', 'IOS'),
  })
  return { send, readWorkspace }
}

it('gives new teams a code that fits and is free', () => {
  expect(chooseTeamCode('CHR', [])).toBe('CHR')
  expect(chooseTeamCode('CHR', ['CHR', 'CHR2'])).toBe('CHR3')
  expect(chooseTeamCode('FRONTEND', ['FRONT'])).toBe('FRON2')
  expect(chooseTeamCode('X', [])).toBe('TX')
})

it('keeps Linear numbers and what blocks what, across teams', async () => {
  const { send, readWorkspace } = await startSplit()
  const { organizationId, web, app: phone } = await readWorkspace()
  const text = `ID,Team,Title,Status,Blocked by
WEB-7,Web,Page,Todo,"IOS-3, WEB-9"
WEB-9,Web,Styles,Todo,WEB-7
IOS-3,Phone,Screen,Todo,
IOS-4,Phone,Gone,Canceled,
WEB-2,Web,Old,Todo,IOS-4
`
  const plan = planImport(readLinearExport(text), {
    readStatus: (name) => guessStatus(name, []),
    readPerson: () => null,
  })
  expect(plan.waits).toEqual([
    { key: 'WEB-7', waitsOnKey: 'IOS-3' },
    { key: 'WEB-7', waitsOnKey: 'WEB-9' },
    { key: 'WEB-9', waitsOnKey: 'WEB-7' },
  ])
  const pick = (code: string) => plan.issues.filter(({ key }) => key.startsWith(code))
  const projects: never[] = []
  await send(`/teams/${web.id}/import`, { projects, issues: pick('WEB') })
  await send(`/teams/${phone.id}/import`, { projects, issues: pick('IOS') })
  const numbers = async (id: string) =>
    (await send(`/teams/${id}/issues`)).body.map(({ number }: { number: number }) => number).sort()
  expect(await numbers(web.id)).toEqual([2, 7, 9])
  expect(await numbers(phone.id)).toEqual([3])
  const next = await send(`/teams/${web.id}/issues`, { title: 'After' })
  expect(next.body.number).toBe(10)

  const path = `/workspaces/${organizationId}/import/waits`
  const input = { teamIds: [web.id, phone.id], waits: plan.waits }
  expect((await send(path, input)).body).toEqual({ addedCount: 2 })
  expect((await send(path, input)).body).toEqual({ addedCount: 0 })
  const outsider = await startTeam(app)
  expect((await outsider.send(path, input)).status).toBe(404)
})

it('brings in one team without the teams it was tied to', async () => {
  const { send, readWorkspace } = await startSplit()
  const { web, app: phone } = await readWorkspace()
  const text = `ID,Team,Title,Status,Blocked by,Parent issue
WEB-1,Web,Page,Todo,IOS-1,IOS-2
WEB-2,Web,Styles,Todo,WEB-1,
IOS-1,Phone,Screen,Todo,,
IOS-2,Phone,Launch,Todo,,
`
  const picked = readLinearExport(text).filter(({ teamCode }) => teamCode === 'WEB')
  const plan = planImport(picked, { readStatus: () => 'todo', readPerson: () => null })
  expect(plan.waits).toEqual([{ key: 'WEB-2', waitsOnKey: 'WEB-1' }])
  const saved = await send(`/teams/${web.id}/import`, { projects: [], issues: plan.issues })
  expect(saved.body.createdKeys.toSorted()).toEqual(['WEB-1', 'WEB-2'])
  const { body: issues } = await send(`/teams/${web.id}/issues`)
  expect(issues.map(({ parentId }: { parentId: string | null }) => parentId)).toEqual([null, null])
  expect((await send(`/teams/${phone.id}/issues`)).body).toEqual([])
})

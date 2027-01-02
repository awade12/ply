import type { ClientResponse } from 'hono/client'
import type { Client } from './client.ts'
import type { Successful } from './read-json.ts'

type Answer<Request extends (...input: never[]) => Promise<ClientResponse<unknown>>> = Successful<
  Awaited<ReturnType<Request>>
>

type TeamIssues = Client['teams'][':teamId']['issues']

export type Workspace = Answer<Client['workspaces']['$get']>[number]
export type Team = Workspace['teams'][number]
export type Label = Workspace['labels'][number]
export type SavedView = Workspace['views'][number]
export type Person = Workspace['people'][number]

export type Issue = Answer<TeamIssues['$get']>[number]
export type IssueDetail = Answer<TeamIssues[':number']['$get']>
export type IssueEvent = IssueDetail['events'][number]

export type Moves = Answer<Client['moves'][':organizationId']['$get']>
export type Move = Moves['yours'][number]
export type Mention = Moves['mentions'][number]

export type UnsortedCount = Answer<
  Client['workspaces'][':organizationId']['unsorted']['$get']
>[number]

export type Holding = Answer<Client['moves'][':organizationId']['counts']['$get']>[number]

export type Cycle = Answer<Client['teams'][':teamId']['cycles']['$get']>[number]

export type Project = Answer<Client['workspaces'][':organizationId']['projects']['$get']>[number]

export type UnsortedIssue = Answer<Client['teams'][':teamId']['unsorted']['$get']>[number]

type Documents = Client['documents'][':documentId']

export type DocumentSummary = Answer<
  Client['workspaces'][':organizationId']['documents']['$get']
>[number]
export type OpenDocument = Answer<Documents['$get']>

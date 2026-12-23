// The longer address came first, and links that people already shared must keep working.
import { Hono } from 'hono'
import type { Services } from '../services.ts'
import { loadPublicRoadmap, matchName, matchTeam } from './load-public-roadmap.ts'

export function createRoadmapRoutes({ database }: Services) {
  return new Hono()
    .get('/:name', async (context) => {
      context.header('Cache-Control', 'no-cache')
      return context.json(await loadPublicRoadmap(database, matchName(context.req.param('name'))))
    })
    .get('/:workspace/:team', async (context) => {
      const { workspace, team } = context.req.param()
      context.header('Cache-Control', 'no-cache')
      return context.json(await loadPublicRoadmap(database, matchTeam(workspace, team)))
    })
}

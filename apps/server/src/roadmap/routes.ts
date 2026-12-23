import { Hono } from 'hono'
import type { Services } from '../services.ts'
import { loadPublicRoadmap } from './load-public-roadmap.ts'

export function createRoadmapRoutes({ database }: Services) {
  return new Hono().get('/:workspace/:team', async (context) => {
    const { workspace, team } = context.req.param()
    context.header('Cache-Control', 'no-cache')
    return context.json(await loadPublicRoadmap(database, workspace, team))
  })
}

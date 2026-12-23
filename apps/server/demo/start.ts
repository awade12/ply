// Runs the app with a made-up team in its own database, so real work is never touched.
// The address is 127.0.0.1 because browsers share sign-ins between every port of localhost.
import { randomBytes } from 'node:crypto'
import { connectDatabase, migrateDatabase } from '@tracker/database'
import { addSampleWork } from './add-sample-work.ts'
import { demoEmail } from './sample.ts'

const demoName = 'tracker_demo'
const port = '3200'
const address = `http://127.0.0.1:${port}`

async function prepareDatabase(mainUrl: string, isFresh: boolean) {
  const { connection } = connectDatabase(mainUrl, 1)
  try {
    if (isFresh) await connection`drop database if exists ${connection(demoName)} with (force)`
    const found = await connection`select 1 from pg_database where datname = ${demoName}`
    if (found.length === 0) await connection`create database ${connection(demoName)}`
  } finally {
    await connection.end()
  }
  const demoUrl = new URL(mainUrl)
  demoUrl.pathname = demoName
  await migrateDatabase(demoUrl.href)
  await addSampleWork(demoUrl.href)
  return demoUrl.href
}

const { DATABASE_URL, AUTH_SECRET, STORAGE_URL } = process.env
if (!DATABASE_URL) throw new Error('Set DATABASE_URL in .env first')

const localStorage = 'http://127.0.0.1:9020'
const hasLocalStorage =
  !STORAGE_URL &&
  (await fetch(`${localStorage}/health`)
    .then(({ ok }) => ok)
    .catch(() => false))

Object.assign(process.env, {
  ...(hasLocalStorage && {
    STORAGE_URL: localStorage,
    STORAGE_ACCESS_KEY: 'ply-dev',
    STORAGE_SECRET_KEY: 'ply-dev-secret',
  }),
  STORAGE_BUCKET: 'ply-demo',
  DATABASE_URL: await prepareDatabase(DATABASE_URL, process.argv.includes('--fresh')),
  AUTH_SECRET: AUTH_SECRET || randomBytes(32).toString('hex'),
  APP_URL: address,
  PORT: port,
  WEB_FOLDER: '../web/dist',
  RESEND_API_KEY: '',
  SMTP_URL: '',
  SIGN_UP_EMAILS: '',
  GITHUB_CLIENT_ID: '',
  GITHUB_CLIENT_SECRET: '',
})
await import('../src/main.ts')
if (!STORAGE_URL && !hasLocalStorage) console.log('To try files too, run pnpm storage:start first')
console.log(`Open ${address} and sign in as ${demoEmail}`)

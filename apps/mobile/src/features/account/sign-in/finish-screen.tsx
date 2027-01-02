// A sign-in link from an email opens in Safari, which then opens the app here instead of closing the page it started from.
import { router, useLocalSearchParams } from 'expo-router'
import { dismissAuthSession } from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { EmptyPage } from '../../../shared/surface/empty-page.tsx'
import { useSession } from '../session.tsx'
import { finishSignIn } from './sign-in.ts'

export function FinishScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>()
  const { startSession } = useSession()
  const [problem, setProblem] = useState<string>()

  useEffect(() => {
    dismissAuthSession()
    finishSignIn(code)
      .then(startSession)
      .catch((error: Error) => setProblem(error.message))
  }, [code, startSession])

  if (!problem) return <EmptyPage />
  return (
    <EmptyPage
      title="Can't sign in"
      text={problem}
      action="Start again"
      onAction={() => router.replace('/connect')}
    />
  )
}

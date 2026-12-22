import { stripMarkdown } from '@tracker/contract'
import { collectEvents } from '../collect-events.ts'
import { findPlace, type TellServices, tellPerson } from '../tell-person.ts'
import { type Mention, takeMentions } from './take-mentions.ts'

const maxLetters = 300

function describeMention(mention: Mention, appUrl: string) {
  const { slug, code, number, title, text, commentId, actorName } = mention
  const words = stripMarkdown(text)
  const short = words.length > maxLetters ? `${words.slice(0, maxLetters).trimEnd()}…` : words
  return {
    title: `${actorName ?? 'Someone'} mentioned you in ${code}-${number}`,
    body: `${title}\n${short}`,
    url: `${findPlace(appUrl, slug)}/${code}/${number}#comment-${commentId}`,
    tag: `comment-${commentId}`,
  }
}

export function watchMentions(services: TellServices, waitMilliseconds = 3000) {
  const { database, environment, feed } = services
  return collectEvents({
    feed,
    waitMilliseconds,
    choose: ({ kind, issueId }) => (kind === 'commented' ? issueId : null),
    async tellPeople(issueIds: string[]) {
      const mentions = await takeMentions(database, issueIds)
      await Promise.all(
        mentions.map((mention) =>
          tellPerson(services, mention, describeMention(mention, environment.APP_URL)),
        ),
      )
    },
  })
}

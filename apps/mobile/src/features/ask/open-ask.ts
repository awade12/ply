// `words` tell Claude what the person has open, and `name` tells the person.
import { router } from 'expo-router'

export type AskAbout = { name: string; words: string }

export const openAsk = (about?: AskAbout) => router.push({ pathname: '/ask', params: about })

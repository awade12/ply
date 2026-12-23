import { createContext, useContext } from 'react'

type Ask = { isOpen: boolean; isWorking: boolean; open: () => void; toggle: () => void }

const nothing = () => {}

export const AskContext = createContext<Ask>({
  isOpen: false,
  isWorking: false,
  open: nothing,
  toggle: nothing,
})

export const useAsk = () => useContext(AskContext)

export const useOpenAsk = () => useAsk().open

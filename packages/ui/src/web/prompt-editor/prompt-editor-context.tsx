"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { createDockStore } from "./dockStore"

import type {
  PromptEditorKind,
  PromptEditorMode,
} from "./prompt-editor-surface"
import type { Dispatch, FC, PropsWithChildren, SetStateAction } from "react"

const DEFAULT_PROMPT_EDITOR_VALUE: PromptEditorValue = {
  kind: "video",
  mode: "text",
  prompt: "",
}

const PromptEditorContext = createContext<PromptEditorContextValue | null>(null)

const PromptEditorProvider: FC<
  PropsWithChildren<PromptEditorProviderProps>
> = ({ children, defaultValue = DEFAULT_PROMPT_EDITOR_VALUE }) => {
  const [store] = useState(createDockStore)
  const [value, setValue] = useState(defaultValue)
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const contextValue = useMemo(
    () => ({
      store,
      value,
      setValue,
      target,
      setTarget,
    }),
    [store, target, value]
  )

  useEffect(() => () => store.dispose(), [store])

  return (
    <PromptEditorContext.Provider value={contextValue}>
      {children}
    </PromptEditorContext.Provider>
  )
}

function usePromptEditorContext() {
  return useContext(PromptEditorContext)
}

export {
  DEFAULT_PROMPT_EDITOR_VALUE,
  PromptEditorProvider,
  usePromptEditorContext,
}

export interface PromptEditorValue {
  kind: PromptEditorKind
  mode: PromptEditorMode
  prompt: string
}

interface PromptEditorContextValue {
  store: ReturnType<typeof createDockStore>
  value: PromptEditorValue
  setValue: Dispatch<SetStateAction<PromptEditorValue>>
  target: HTMLElement | null
  setTarget: Dispatch<SetStateAction<HTMLElement | null>>
}

interface PromptEditorProviderProps {
  defaultValue?: PromptEditorValue
}

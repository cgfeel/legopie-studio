"use client"

import { createContext, useContext, useMemo, useState } from "react"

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
  const [value, setValue] = useState(defaultValue)
  const [dockVisible, setDockVisible] = useState(false)
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const contextValue = useMemo(
    () => ({
      value,
      setValue,
      dockVisible,
      setDockVisible,
      target,
      setTarget,
    }),
    [value, dockVisible, target]
  )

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
  value: PromptEditorValue
  setValue: Dispatch<SetStateAction<PromptEditorValue>>
  dockVisible: boolean
  setDockVisible: Dispatch<SetStateAction<boolean>>
  target: HTMLElement | null
  setTarget: Dispatch<SetStateAction<HTMLElement | null>>
}

interface PromptEditorProviderProps {
  defaultValue?: PromptEditorValue
}

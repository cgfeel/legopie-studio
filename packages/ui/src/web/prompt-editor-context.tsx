"use client"

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type FC,
  type PropsWithChildren,
  type SetStateAction,
} from "react"

import type {
  PromptEditorKind,
  PromptEditorMode,
} from "./prompt-editor-surface"

export interface PromptEditorValue {
  kind: PromptEditorKind
  mode: PromptEditorMode
  prompt: string
}

export const DEFAULT_PROMPT_EDITOR_VALUE: PromptEditorValue = {
  kind: "video",
  mode: "text",
  prompt: "",
}

interface PromptEditorContextValue {
  value: PromptEditorValue
  setValue: Dispatch<SetStateAction<PromptEditorValue>>
  dockVisible: boolean
  setDockVisible: Dispatch<SetStateAction<boolean>>
  target: HTMLElement | null
  setTarget: Dispatch<SetStateAction<HTMLElement | null>>
}

const PromptEditorContext = createContext<PromptEditorContextValue | null>(null)

export function usePromptEditorContext() {
  return useContext(PromptEditorContext)
}

interface PromptEditorProviderProps {
  defaultValue?: PromptEditorValue
}

export const PromptEditorProvider: FC<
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

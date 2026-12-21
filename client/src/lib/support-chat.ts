export type SupportTopic =
  | "trial"
  | "pricing"
  | "demo"
  | "technical"
  | "other"

export interface SupportChatRequest {
  topic?: SupportTopic
  message?: string
  sourcePage?: string
}

type Listener = (request: SupportChatRequest) => void

const listeners = new Set<Listener>()

/**
 * Opens the in-app support chat from anywhere (landing CTAs, pricing cards,
 * FAQ links). The launcher owns the actual panel state.
 */
export function openSupportChat(request: SupportChatRequest = {}) {
  const payload: SupportChatRequest = {
    ...request,
    sourcePage:
      request.sourcePage ??
      (typeof window !== "undefined" ? window.location.href : ""),
  }

  for (const listener of listeners) {
    listener(payload)
  }
}

export function subscribeSupportChat(listener: Listener) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

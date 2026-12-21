import { useEffect, useRef } from "react"

import {
  playNotificationSound,
  primeNotificationSound,
} from "@/lib/notification-sound"

/**
 * Plays the chat notification sound whenever `count` grows.
 *
 * `count` is expected to increase when an incoming message arrives (for
 * example `unreadForAdmin` or `unreadForVisitor`) and may reset to zero once
 * the conversation is read. `ready` must only become true after the first
 * successful fetch, so existing unread messages never ring on page load. Set
 * `enabled` to false while the conversation is on screen.
 */
export function useNotificationSound(
  count: number,
  enabled = true,
  ready = true,
) {
  const previous = useRef<number | null>(null)

  useEffect(() => {
    primeNotificationSound()
  }, [])

  useEffect(() => {
    if (!enabled || !ready) {
      previous.current = null
      return
    }

    if (previous.current === null) {
      previous.current = count
      return
    }

    if (count > previous.current) {
      playNotificationSound()
    }

    previous.current = count
  }, [count, enabled, ready])
}

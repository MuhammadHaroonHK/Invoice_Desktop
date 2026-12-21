/**
 * Chat notification sound.
 *
 * The audio file lives in `client/public/sounds`, so Vite serves it from
 * `/sounds/...` in development and in the production build. Browsers only
 * allow audio to start after the user has interacted with the page, so
 * `primeNotificationSound` unlocks playback on the first pointer/key gesture.
 */

export const NOTIFICATION_SOUND_SRC = "/sounds/message-notification.mp3"

const NOTIFICATION_VOLUME = 0.7

let audio: HTMLAudioElement | null = null
let primeListenersAttached = false

function getAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") {
    return null
  }

  if (!audio) {
    audio = new Audio(NOTIFICATION_SOUND_SRC)
    audio.preload = "auto"
    audio.volume = NOTIFICATION_VOLUME
  }

  return audio
}

/** Plays a muted sample during a gesture so later sounds are allowed. */
function unlockOnGesture() {
  const element = getAudio()

  if (!element) return

  element.muted = true

  const finish = () => {
    element.pause()
    element.currentTime = 0
    element.muted = false
  }

  void element.play().then(finish).catch(finish)

  window.removeEventListener("pointerdown", handleFirstGesture)
  window.removeEventListener("keydown", handleFirstGesture)
}

function handleFirstGesture() {
  unlockOnGesture()
}

/**
 * Registers one-time gesture listeners that unlock notification playback.
 * Safe to call repeatedly.
 */
export function primeNotificationSound(): void {
  if (typeof window === "undefined" || primeListenersAttached) return

  primeListenersAttached = true

  // The user may have already clicked before this hook mounted (for example
  // while signing in), in which case playback can be unlocked immediately.
  if (navigator.userActivation?.hasBeenActive) {
    unlockOnGesture()
    return
  }

  window.addEventListener("pointerdown", handleFirstGesture, { once: true })
  window.addEventListener("keydown", handleFirstGesture, { once: true })
}

/** Plays the notification sound. Silently ignores autoplay rejections. */
export function playNotificationSound(): void {
  const element = getAudio()

  if (!element) return

  try {
    element.currentTime = 0
    void element.play().catch(() => {
      // Autoplay is blocked until the next user gesture; the prime listeners
      // registered above will unlock it.
    })
  } catch {
    // Ignore browsers that cannot start the media element.
  }
}

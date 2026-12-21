export interface PrintFixDesktopBridge {
  platform: string
  print: () => void
  quit: () => void
}

declare global {
  interface Window {
    printfixDesktop?: PrintFixDesktopBridge
  }
}

/** True when the UI is running inside the packaged Electron desktop app. */
export function isDesktopRuntime(): boolean {
  return typeof window !== "undefined" && Boolean(window.printfixDesktop)
}

/** Use Electron's native print dialog in desktop mode, browser print on web. */
export function printCurrentView() {
  if (window.printfixDesktop?.print) {
    window.printfixDesktop.print()
    return
  }

  window.print()
}

export function quitDesktopApp() {
  window.printfixDesktop?.quit()
}

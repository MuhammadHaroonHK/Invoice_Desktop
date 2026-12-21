import http from "node:http"
import path from "node:path"

import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  session,
  shell,
} from "electron"

import { createApiApp } from "./api"
import { DesktopStore } from "./store"

app.setName("PrintFix")

if (!app.requestSingleInstanceLock()) {
  app.quit()
  process.exit(0)
}

let mainWindow: BrowserWindow | null = null
let localServer: http.Server | null = null
let store: DesktopStore | null = null
let shuttingDown = false

function rendererDirectory() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "client")
  }

  return path.resolve(app.getAppPath(), "..", "client", "dist")
}

function startLocalServer(dataDir: string) {
  store = new DesktopStore(dataDir)
  const rendererDir = rendererDirectory()
  const expressApp = createApiApp(store, { rendererDir })

  return new Promise<{ port: number; server: http.Server }>((resolve, reject) => {
    const server = http.createServer(expressApp)

    server.once("error", reject)
    server.listen(0, "127.0.0.1", () => {
      const address = server.address()

      if (!address || typeof address === "string") {
        reject(new Error("Could not determine the local server port."))
        return
      }

      resolve({ port: address.port, server })
    })
  })
}

function configureDownloads() {
  session.defaultSession.on("will-download", (_event, item, webContents) => {
    const parent = BrowserWindow.fromWebContents(webContents)
    const defaultPath = path.join(app.getPath("downloads"), item.getFilename())
    const options = {
      title: "Save file",
      defaultPath,
      buttonLabel: "Save",
    }
    const result = parent
      ? dialog.showSaveDialogSync(parent, options)
      : dialog.showSaveDialogSync(options)

    if (!result) {
      item.cancel()
      return
    }

    item.setSavePath(result)
  })
}

function configureExternalLinks(window: BrowserWindow, appOrigin: string) {
  function isLocalUrl(rawUrl: string) {
    try {
      return new URL(rawUrl).origin === appOrigin
    } catch {
      return false
    }
  }

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      void shell.openExternal(url)
    }
    return { action: "deny" }
  })

  window.webContents.on("will-navigate", (event, url) => {
    if (isLocalUrl(url)) return

    event.preventDefault()

    if (url.startsWith("http://") || url.startsWith("https://")) {
      void shell.openExternal(url)
    } else if (url.startsWith("mailto:")) {
      void shell.openExternal(url)
    }
  })
}

function configurePrintingAndQuit() {
  ipcMain.on("printfix:print", (event) => {
    const webContents = event.sender

    webContents.print({ printBackground: true }, (success, failureReason) => {
      if (!success && failureReason) {
        console.error("[print] failed", failureReason)
      }
    })
  })

  ipcMain.on("printfix:quit", () => {
    app.quit()
  })
}

function createWindow(url: string) {
  const window = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: "PrintFix",
    backgroundColor: "#0f172a",
    show: false,
    autoHideMenuBar: true,
    icon: app.isPackaged
      ? undefined
      : path.join(app.getAppPath(), "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow = window
  const appOrigin = new URL(url).origin

  configureExternalLinks(window, appOrigin)

  window.once("ready-to-show", () => {
    window.show()
  })

  window.on("closed", () => {
    if (mainWindow === window) mainWindow = null
  })

  void window.loadURL(url)
}

app.on("second-instance", () => {
  if (!mainWindow) return

  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
})

app.whenReady().then(async () => {
  try {
    Menu.setApplicationMenu(null)
    configureDownloads()
    configurePrintingAndQuit()

    const started = await startLocalServer(app.getPath("userData"))
    localServer = started.server

    createWindow(`http://127.0.0.1:${started.port}`)
  } catch (error) {
    console.error("[desktop] failed to start", error)
    dialog.showErrorBox(
      "PrintFix could not start",
      error instanceof Error ? error.message : String(error),
    )
    app.quit()
  }
})

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length > 0 || !localServer) return
  const address = localServer.address()

  if (address && typeof address !== "string") {
    createWindow(`http://127.0.0.1:${address.port}`)
  }
})

app.on("window-all-closed", () => {
  app.quit()
})

app.on("before-quit", () => {
  if (shuttingDown) return
  shuttingDown = true

  try {
    localServer?.close()
  } catch (error) {
    console.error("[desktop] failed to close local server", error)
  }

  try {
    store?.close()
  } catch (error) {
    console.error("[desktop] failed to close local database", error)
  }
})

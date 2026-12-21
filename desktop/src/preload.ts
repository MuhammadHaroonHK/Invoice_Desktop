import { contextBridge, ipcRenderer } from "electron"

contextBridge.exposeInMainWorld("printfixDesktop", {
  platform: process.platform,
  print: () => {
    ipcRenderer.send("printfix:print")
  },
  quit: () => {
    ipcRenderer.send("printfix:quit")
  },
})

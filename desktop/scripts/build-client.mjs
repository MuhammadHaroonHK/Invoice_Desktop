import { spawnSync } from "node:child_process"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const desktopDir = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const clientDir = resolve(desktopDir, "..", "client")
const npm = process.platform === "win32" ? "npm.cmd" : "npm"

const result = spawnSync(npm, ["--prefix", clientDir, "run", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    VITE_API_BASE_URL: "/api",
  },
})

if (result.error) {
  console.error(result.error)
  process.exit(1)
}

process.exit(result.status ?? 1)

/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Express API, e.g. `/api` (Vite proxy) or an absolute URL. */
  readonly VITE_API_BASE_URL: string
  /** "true" makes feature API modules return local fixtures instead of calling the API. */
  readonly VITE_ENABLE_MOCKS: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

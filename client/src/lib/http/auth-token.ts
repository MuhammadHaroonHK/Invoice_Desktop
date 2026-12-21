/**
 * Optional bearer-token source for non-cookie clients.
 *
 * Browser sessions use HttpOnly cookies, so nothing is stored in localStorage.
 * If a future integration needs bearer tokens, register an in-memory reader.
 */
let tokenReader: () => string | null = () => null

export function getAccessToken() {
  return tokenReader()
}

export function setAccessTokenReader(reader: () => string | null) {
  tokenReader = reader
}

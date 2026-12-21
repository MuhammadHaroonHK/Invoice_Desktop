const UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ"
const LOWERCASE = "abcdefghijkmnopqrstuvwxyz"
const DIGITS = "23456789"
const SYMBOLS = "!@#$%&*+-_=?"
const ALL = `${UPPERCASE}${LOWERCASE}${DIGITS}${SYMBOLS}`

function randomIndex(max: number) {
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)

  return (values[0] ?? 0) % max
}

function pick(alphabet: string) {
  return alphabet.charAt(randomIndex(alphabet.length))
}

/**
 * Creates a 16-character password with at least one character from every
 * class. The result is shuffled so the guaranteed characters are not always in
 * the same positions.
 */
export function generatePassword(length = 16) {
  const characters = [
    pick(UPPERCASE),
    pick(LOWERCASE),
    pick(DIGITS),
    pick(SYMBOLS),
  ]

  while (characters.length < Math.max(length, characters.length)) {
    characters.push(pick(ALL))
  }

  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1)
    const current = characters[index] ?? ""
    characters[index] = characters[swapIndex] ?? ""
    characters[swapIndex] = current
  }

  return characters.join("")
}

// The museum reproductions are always available. A shop piece can be
// displayed only if it still belongs to the current save's collection.
import { collection, readCollection } from '../shops/catalog.js'
import { plates } from '../shops/nabeshima/collection.js'

export const defaultDisplay = 2962
const byId = new Map(
  [...plates, ...collection].map((piece) => [piece.id, piece]),
)

export function readDisplay(id, pots) {
  const piece = byId.get(id)
  return piece && (piece.dish || readCollection(pots).includes(id))
    ? id
    : defaultDisplay
}

export function available(pots) {
  return [...plates, ...readCollection(pots).map((id) => byId.get(id))]
}

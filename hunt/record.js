// Independent of the wind chime chapters. A cleared path stays open,
// including after a failed attempt or an interrupted practice round.
export const motif = '山桜'
export function readHunt(raw) {
  const valid = (n, max) =>
    Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0
  return {
    stage: valid(raw?.stage, 4),
    best: valid(raw?.best, 300),
    rewarded: raw?.rewarded === true,
  }
}

// Only a scored success adds a motif. A second, higher score can still
// update the log without handing over a second porcelain fragment.
export function awardYamazakura(save) {
  const { hunt, motifs } = save.tale
  if (hunt.rewarded) return false
  hunt.rewarded = true
  if (motifs.includes(motif)) return false
  motifs.push(motif)
  return true
}
export function recordHunt(save, round) {
  const hunt = save.tale.hunt
  if (hunt.stage !== 4 || round.practice || !round.success) return false
  hunt.best = Math.max(hunt.best, round.score)
  return awardYamazakura(save)
}

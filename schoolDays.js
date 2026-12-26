import { schoolUniform } from './schoolUniform.js'

// A saved game only needs the story flag. Each participating actor owns
// one reversible fitting. None of the hand or face pivots leave the rig.
export function setSchoolDays(hero, car, active) {
  const young = Boolean(active)
  if (young) hero.school ??= schoolUniform(hero)
  hero.young = young
  hero.school?.show(young)
  car?.rig?.schoolDays(hero)
}

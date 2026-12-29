// Heights in metres, measured at the soles relative to the water in the field.
// The carriage accelerates from rest and brakes to launch speed at the final
// crosshead. The free trajectory then clears the doors before they shut.
export const shaftDepth = 140
export const freeDepth = 14
const ejectionSpeed = 19,
  coast = 2.5
// The field opens on its own shot clock. The command cut and the player's
// LAUNCH input both hold this clock at fieldEnd with all three doors parked.
export const fieldEnd = 7.54
export const ignition = fieldEnd + 2,
  railTime = 4.5,
  release = ignition + railTime
export const impact = release + coast,
  launchEnd = impact + 2
// A tray travels underneath the neighbouring field, including its tallest
// rice leaves. Each armoured shutter runs in its own recess below the trays.
export const paddy = {
  lower: 0.74,
  down: 1.53,
  slide: 1.71,
  open: 3.09,
  return: impact + 0.14,
  shut: impact + 1.24,
  raise: impact + 1.32,
  flush: impact + 1.84,
  depth: 1.04,
}
// Measured from the same clock as the soles of the machine. On the way
// out the lowest pair leads, only once both soles have cleared the lip.
export const shutters = [
  { axis: 'z', y: -2.25, open: 3.2, close: release + 2.06 },
  { axis: 'x', y: -14.25, open: 4.55, close: release + 1.62 },
  { axis: 'z', y: -26.25, open: 5.9, close: release + 1.18 },
]
export const unsealTime = 0.78,
  sealTime = 0.43
export const overhead = shutters[2].close - 0.05
const run = shaftDepth - freeDepth
const a = 3 * run - ejectionSpeed * railTime
const b = ejectionSpeed * railTime - 2 * run
const gravity = ((ejectionSpeed * coast - freeDepth) * 2) / (coast * coast)

// Brake as soon as Hakuji separates. The empty pallet must descend past
// the deepest bulkhead before it can close, then ease back into the bay.
export function carriageHeight(time, height) {
  if (time <= release) return height
  const brake = 0.26
  const age = time - release
  if (age < brake)
    return -freeDepth + ejectionSpeed * age * (1 - age / (2 * brake))
  const top = -freeDepth + (ejectionSpeed * brake) / 2
  const u = Math.min(1, (age - brake) / 4)
  return top - (shaftDepth + top) * u * u * (3 - 2 * u)
}

export function ascent(time) {
  if (time < ignition) return { height: -shaftDepth, speed: 0 }
  if (time >= impact) return { height: 0, speed: 0 }
  if (time < release) {
    const u = (time - ignition) / railTime
    return {
      height: -shaftDepth + (a + b * u) * u * u,
      speed: ((2 * a + 3 * b * u) * u) / railTime,
    }
  }
  const age = time - release
  return {
    height: -freeDepth + age * (ejectionSpeed - 0.5 * gravity * age),
    speed: ejectionSpeed - gravity * age,
  }
}

// The original clamp/landing animation is keyed from 4 (clamps) to 6
// (ignition), then resumes at 6 when the carriage releases the machine.
export const surfaceTime = (time) =>
  6 + Math.min(0, time - ignition) + Math.max(0, time - release)

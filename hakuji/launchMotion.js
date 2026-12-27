// Heights in metres, measured at the soles relative to the water in the field.
// The carriage accelerates from rest and brakes to launch speed at the final
// crosshead. The free trajectory then clears the doors before they shut.
export const shaftDepth = 140
export const freeDepth = 14
const ejectionSpeed = 19,
  coast = 2.5
export const ignition = 6,
  railTime = 4.5,
  release = ignition + railTime
export const impact = release + coast,
  launchEnd = impact + 2
const run = shaftDepth - freeDepth
const a = 3 * run - ejectionSpeed * railTime
const b = ejectionSpeed * railTime - 2 * run
const gravity = ((ejectionSpeed * coast - freeDepth) * 2) / (coast * coast)

// Linear braking to a stop while the machine is already in free flight.
export function carriageHeight(time, height) {
  if (time <= release) return height
  const duration = 0.65
  const age = Math.min(duration, time - release)
  return -freeDepth + ejectionSpeed * age * (1 - age / (2 * duration))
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

// Keep surface choreography (doors, forward arc, landing) on its own clock.
export const surfaceTime = (time) =>
  Math.min(time, ignition) + Math.max(0, time - release)

// A 45 cm rim has a little lateral forgiveness on the downstroke.
// Cap angular error too, so a nearby insect behind the handle cannot score.
export function reachable(distance, dot, error) {
  return (
    distance <= 2.25 && dot > 0 && error < 0.175 && error * distance <= 0.28
  )
}

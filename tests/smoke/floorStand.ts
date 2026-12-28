/** Painted front lip of the floorboards, then the DH-054 stand line about 1/3 back. */
export function standFloorY(room: { y: number; height: number }): number {
  const painted = Math.max(96, room.height * 0.1)
  const frontFromTop = room.height - painted
  const backFromTop = Math.round(room.height * (848 / 1178))
  const span = frontFromTop - backFromTop
  if (!(span > 0)) {
    return room.y + room.height - painted
  }
  const standFromTop = frontFromTop - span / 3
  return room.y + Math.round(standFromTop)
}

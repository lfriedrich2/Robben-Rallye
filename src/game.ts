export type Point = { row: number; col: number }
export type Seal = { id: number; size: number; cells: Point[] }
export type PlayerBoard = { seals: Seal[]; shots: Point[] }

export const SHIP_SIZES = [1, 1, 2, 2, 3, 3]

export function keyOf(point: Point): string {
  return `${point.row}-${point.col}`
}

export function canPlace(cells: Point[], boardSize: number, placed: Seal[]): boolean {
  const occupied = new Set(placed.flatMap((seal) => seal.cells.map(keyOf)))
  const unique = new Set(cells.map(keyOf))
  if (unique.size !== cells.length) return false
  return cells.every((cell) => cell.row >= 0 && cell.col >= 0 && cell.row < boardSize && cell.col < boardSize && !occupied.has(keyOf(cell)))
}

export function buildRandomBoard(boardSize: number): Seal[] {
  for (let boardAttempt = 0; boardAttempt < 100; boardAttempt += 1) {
    const seals: Seal[] = []
    for (let index = 0; index < SHIP_SIZES.length; index += 1) {
      const size = SHIP_SIZES[index]
      let placed = false
      for (let attempt = 0; attempt < 500 && !placed; attempt += 1) {
        const horizontal = Math.random() < 0.5
        const row = Math.floor(Math.random() * (horizontal ? boardSize : boardSize - size + 1))
        const col = Math.floor(Math.random() * (horizontal ? boardSize - size + 1 : boardSize))
        const cells = Array.from({ length: size }, (_, offset) => ({ row: row + (horizontal ? 0 : offset), col: col + (horizontal ? offset : 0) }))
        if (canPlace(cells, boardSize, seals)) {
          seals.push({ id: index, size, cells })
          placed = true
        }
      }
    }
    if (seals.length === SHIP_SIZES.length) return seals
  }
  return []
}

export function isHit(seals: Seal[], point: Point): boolean {
  return seals.some((seal) => seal.cells.some((cell) => cell.row === point.row && cell.col === point.col))
}

export function countHits(seals: Seal[], shots: Point[]): number {
  const occupied = new Set(seals.flatMap((seal) => seal.cells.map(keyOf)))
  const uniqueShots = new Set(shots.map(keyOf))
  return [...uniqueShots].filter((shot) => occupied.has(shot)).length
}

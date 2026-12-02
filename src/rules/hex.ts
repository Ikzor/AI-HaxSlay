export const key = (q: number, r: number): string => `${q},${r}`;

export const DIRECTIONS = [
  [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1],
] as const;

export function neighbourKeys(q: number, r: number): string[] {
  return DIRECTIONS.map(([dq, dr]) => key(q + dq, r + dr));
}

/* Utilidades compartidas */
export function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
export function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}
export function elegir<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
/** delta con límite para evitar saltos tras pausas */
export function dtsafe(dt: number): number {
  return Math.min(dt, 0.05);
}

// fflate 0.6 не отдаёт типы через package.json "exports", поэтому демо
// объявляет только те функции, которые реально использует.
declare module "fflate" {
  export function unzipSync(data: Uint8Array): Record<string, Uint8Array>
  export function strFromU8(data: Uint8Array): string
  export function inflateSync(data: Uint8Array, out?: Uint8Array): Uint8Array
}

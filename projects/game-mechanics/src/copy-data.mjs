// Configuration, events and snapshots contain only records, arrays and primitives.
export function copyData(value, seen = new Map()) {
  if (value === null || typeof value !== "object") return value
  if (seen.has(value)) return seen.get(value)

  const copy = Array.isArray(value) ? new Array(value.length) : {}
  seen.set(value, copy)
  for (const key of Object.keys(value)) {
    const item = copyData(value[key], seen)
    if (key === "__proto__") {
      Object.defineProperty(copy, key, {value: item, enumerable: true, writable: true, configurable: true})
    } else {
      copy[key] = item
    }
  }
  return copy
}

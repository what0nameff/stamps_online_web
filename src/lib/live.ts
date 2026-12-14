export function liveArray<T>(read: () => readonly T[]): T[] {
  return new Proxy([] as T[], {
    get(_target, prop) {
      const list = read() as unknown as Record<PropertyKey, unknown>
      if (prop === Symbol.iterator) {
        const iterate = list[Symbol.iterator] as (() => IterableIterator<T>) | undefined
        return iterate ? iterate.bind(list) : undefined
      }
      const value = list[prop]
      return typeof value === "function" ? value.bind(list) : value
    },
  })
}

export function liveMap<K, V>(read: () => Map<K, V>): Map<K, V> {
  return new Proxy(new Map<K, V>(), {
    get(_target, prop) {
      const map = read() as unknown as Record<PropertyKey, unknown>
      const value = map[prop]
      return typeof value === "function" ? value.bind(read()) : value
    },
  })
}

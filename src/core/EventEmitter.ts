export class EventEmitter<Events extends { [K in keyof Events]: (...args: never[]) => unknown }> {
  private listeners = new Map<keyof Events, Set<(...args: never[]) => unknown>>()

  on<K extends keyof Events>(event: K, listener: Events[K]): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(listener as (...args: never[]) => unknown)
    return () => this.off(event, listener)
  }

  off<K extends keyof Events>(event: K, listener: Events[K]): void {
    this.listeners.get(event)?.delete(listener as (...args: never[]) => unknown)
  }

  emit<K extends keyof Events>(event: K, ...args: Parameters<Events[K]>): void {
    this.listeners.get(event)?.forEach((fn) => (fn as Events[K])(...args))
  }

  clear(): void {
    this.listeners.clear()
  }
}

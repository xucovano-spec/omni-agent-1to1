export type SseEventType =
  | "status.shimmer"
  | "typing.start"
  | "typing.stop"
  | "message.start"
  | "message.delta"
  | "message.done"
  | "tool.call"
  | "tool.result"
  | "hitl.card"
  | "hitl.resolved"
  | "activity.updated";

export interface SseEventEnvelope {
  id: number;
  type: SseEventType;
  data: Record<string, unknown>;
  timestamp: string;
}

type Listener = (event: SseEventEnvelope) => void;

class DotsSseHub {
  private seq = 0;
  private listeners = new Map<string, Set<Listener>>();
  private history: SseEventEnvelope[] = [];

  subscribe(dotId: string, listener: Listener): () => void {
    let set = this.listeners.get(dotId);
    if (!set) {
      set = new Set();
      this.listeners.set(dotId, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
    };
  }

  emit(dotId: string, type: SseEventType, data: Record<string, unknown>): SseEventEnvelope {
    const evt: SseEventEnvelope = {
      id: ++this.seq,
      type,
      data,
      timestamp: new Date().toISOString(),
    };
    this.history.push(evt);
    if (this.history.length > 200) this.history.shift();
    const set = this.listeners.get(dotId);
    if (set) {
      for (const listener of set) {
        listener(evt);
      }
    }
    return evt;
  }

  replayAfter(lastEventId: number): SseEventEnvelope[] {
    return this.history.filter((e) => e.id > lastEventId);
  }
}

export const sseHub = new DotsSseHub();

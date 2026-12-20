/**
 * Small dependency-free metrics primitives used by the indexer.
 *
 * The service intentionally avoids a runtime metrics dependency in the core
 * pipeline. These counters expose Prometheus text while keeping unit tests
 * deterministic and lightweight.
 */

export class Counter {
  private value = 0;

  constructor(
    readonly name: string,
    readonly help: string,
    private readonly reason?: "queue_full" | "drop_threshold"
  ) {}

  inc(amount = 1): void {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error("Counter increments must be finite and non-negative");
    }
    this.value += amount;
  }

  getValue(): number {
    return this.value;
  }

  reset(): void {
    this.value = 0;
  }

  toPrometheus(): string {
    return [
      `# HELP ${this.name} ${this.help}`,
      `# TYPE ${this.name} counter`,
      `${this.name}${this.reason ? `{reason="${this.reason}"}` : ""} ${this.value}`,
      "",
    ].join("\n");
  }
}

export class Gauge {
  private value = 0;

  constructor(
    readonly name: string,
    readonly help: string
  ) {}

  set(value: number): void {
    if (!Number.isFinite(value)) throw new Error("Gauge value must be finite");
    this.value = value;
  }

  toPrometheus(): string {
    return [
      `# HELP ${this.name} ${this.help}`,
      `# TYPE ${this.name} gauge`,
      `${this.name} ${this.value}`,
      "",
    ].join("\n");
  }
}

export const serializationRetriesTotal = new Counter(
  "serialization_retries_total",
  "Number of PostgreSQL serialization or deadlock retries"
);

export const scoreRefreshDeferredTotal = new Counter(
  "score_refresh_deferred_total",
  "Number of post_scores materialized-view refreshes deferred (active concurrent refresh or lock contention)"
);

export const cacheHitsTotal = new Counter("cache_hits_total", "Number of indexer query cache hits");
export const cacheMissesTotal = new Counter(
  "cache_misses_total",
  "Number of indexer query cache misses"
);
export const cacheHitRate = new Gauge(
  "cache_hit_rate",
  "Fraction of query cache requests served from cache"
);

export const wsDroppedFrames = new Counter(
  "ws_dropped_frames_total",
  "Outbound frames evicted from a full WebSocket queue",
  "queue_full"
);
export const wsDisconnects = new Counter(
  "ws_disconnects_total",
  "WebSocket connections closed after exceeding the drop limit",
  "drop_threshold"
);

export function metricsText(): string {
  return [
    serializationRetriesTotal.toPrometheus(),
    scoreRefreshDeferredTotal.toPrometheus(),
    cacheHitsTotal.toPrometheus(),
    cacheMissesTotal.toPrometheus(),
    cacheHitRate.toPrometheus(),
    wsDroppedFrames.toPrometheus(),
    wsDisconnects.toPrometheus(),
  ].join("");
}

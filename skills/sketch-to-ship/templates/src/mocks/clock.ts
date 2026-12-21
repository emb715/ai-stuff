// Mock time. Seeds use the fixed start, so dates never drift between runs.
// Polled resources (jobs, runs, imports) read `clock.now()`, which moves with
// real elapsed time plus any "advance" from the toolbar. `?clock=frozen`
// stops real time, for screenshot baselines.

export const CLOCK_START = Date.parse("2026-01-15T09:00:00.000Z");

const OFFSET_KEY = "demo.clock.offset";
const bootedAt = performance.now();

function frozen(): boolean {
  return new URLSearchParams(window.location.search).get("clock") === "frozen";
}

function offset(): number {
  return Number(sessionStorage.getItem(OFFSET_KEY) ?? "0");
}

export const clock = {
  now(): number {
    const elapsed = frozen() ? 0 : performance.now() - bootedAt;
    return CLOCK_START + offset() + elapsed;
  },
  iso(): string {
    return new Date(clock.now()).toISOString();
  },
  advance(ms: number): void {
    sessionStorage.setItem(OFFSET_KEY, String(offset() + ms));
  },
  reset(): void {
    sessionStorage.removeItem(OFFSET_KEY);
  },
};

/** 0..1 progress of something that started at `startedAt` and takes `durationMs`. */
export function progressOf(startedAt: number, durationMs: number): number {
  return Math.min(1, Math.max(0, (clock.now() - startedAt) / durationMs));
}

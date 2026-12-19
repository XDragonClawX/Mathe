// The timer only wakes the scheduler. The Web Audio clock sets note starts.
const LEAD = 0.085;
const MIN_LEAD = 0.008;

export class AudioClock {
  private timer: number | null = null;
  private next = 0;
  private remaining = 0;
  private running = false;

  constructor(
    private readonly context: BaseAudioContext,
    private readonly schedule: (at: number) => number
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.next = this.context.currentTime + Math.max(MIN_LEAD, this.remaining);
    this.tick();
  }

  stop(reset = false): void {
    if (this.running) this.remaining = Math.max(0, this.next - this.context.currentTime);
    if (reset) this.remaining = 0;
    this.running = false;
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
  }

  private tick = (): void => {
    if (!this.running) return;
    const now = this.context.currentTime;
    if (this.next <= now + LEAD) {
      // Rebase after a main-thread stall instead of replaying missed notes.
      const at = Math.max(now + MIN_LEAD, this.next);
      const interval = this.schedule(at);
      this.next = at + (Number.isFinite(interval) ? Math.max(0.1, interval / 1000) : 1);
    }
    if (this.running) {
      this.timer = window.setTimeout(this.tick, Math.max(5, (this.next - this.context.currentTime - LEAD) * 1000));
    }
  };
}

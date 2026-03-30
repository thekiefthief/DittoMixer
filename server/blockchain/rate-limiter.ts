export class RpcRateLimiter {
  private timestamps: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private pending: Array<() => void> = [];
  private processing = false;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  async acquire(): Promise<void> {
    return new Promise<void>((resolve) => {
      this.pending.push(resolve);
      this.processQueue();
    });
  }

  private processQueue(): void {
    if (this.processing) return;
    this.processing = true;

    const tryNext = () => {
      if (this.pending.length === 0) {
        this.processing = false;
        return;
      }

      const now = Date.now();
      this.timestamps = this.timestamps.filter((t) => now - t < this.windowMs);

      if (this.timestamps.length < this.maxRequests) {
        this.timestamps.push(now);
        const resolve = this.pending.shift()!;
        resolve();
        tryNext();
      } else {
        const oldestInWindow = this.timestamps[0];
        const waitMs = this.windowMs - (now - oldestInWindow) + 10;
        setTimeout(() => tryNext(), waitMs);
      }
    };

    tryNext();
  }
}

export class RateLimiter {
  private timestamps: number[] = [];

  constructor(
    private maxRequests: number,
    private windowMs: number,
  ) {}

  async waitIfNeeded(): Promise<void> {
    const now = Date.now();
    this.timestamps = this.timestamps.filter(t => now - t < this.windowMs);

    if (this.timestamps.length >= this.maxRequests) {
      const oldest = this.timestamps[0];
      const waitMs = this.windowMs - (now - oldest);
      await new Promise(resolve => setTimeout(resolve, waitMs + 10));
    }

    this.timestamps.push(Date.now());
  }

  reset(): void {
    this.timestamps = [];
  }
}

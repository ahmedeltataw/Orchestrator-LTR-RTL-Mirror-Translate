export interface Command {
  readonly name: string;
  execute(): Promise<void>;
}

export interface ExecuteResult {
  success: boolean;
  executed: number;
  failed: number;
  errors: { name: string; error: string }[];
}

export class CommandManager {
  private queue: Command[] = [];

  add(command: Command): void {
    this.queue.push(command);
  }

  clear(): void {
    this.queue.length = 0;
  }

  get length(): number {
    return this.queue.length;
  }

  async executeAll(onProgress?: (current: number, total: number) => void): Promise<ExecuteResult> {
    const total = this.queue.length;
    if (total === 0) return { success: true, executed: 0, failed: 0, errors: [] };

    const errors: { name: string; error: string }[] = [];
    let executed = 0;

    const commands = [...this.queue];
    this.clear();

    for (let i = 0; i < commands.length; i++) {
      try {
        await commands[i].execute();
        executed++;
      } catch (err) {
        errors.push({ name: commands[i].name, error: String(err) });
      }
      onProgress?.(i + 1, total);
    }

    return { success: errors.length === 0, executed, failed: errors.length, errors };
  }
}

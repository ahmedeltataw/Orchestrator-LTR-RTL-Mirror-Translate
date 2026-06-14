import { CommandManager } from '../../src/plugin/commands/CommandManager';

describe('CommandManager', () => {
  describe('add / length / clear', () => {
    it('starts empty', () => {
      const cm = new CommandManager();
      expect(cm.length).toBe(0);
    });

    it('increments length on add', () => {
      const cm = new CommandManager();
      cm.add({ name: 'cmd', execute: async () => {} });
      expect(cm.length).toBe(1);
    });

    it('clear empties the queue', () => {
      const cm = new CommandManager();
      cm.add({ name: 'cmd', execute: async () => {} });
      cm.clear();
      expect(cm.length).toBe(0);
    });
  });

  describe('executeAll', () => {
    it('executes commands in order', async () => {
      const cm = new CommandManager();
      const order: number[] = [];
      cm.add({ name: 'a', execute: async () => { order.push(1); } });
      cm.add({ name: 'b', execute: async () => { order.push(2); } });
      cm.add({ name: 'c', execute: async () => { order.push(3); } });

      const result = await cm.executeAll();
      expect(order).toEqual([1, 2, 3]);
      expect(result.success).toBe(true);
      expect(result.executed).toBe(3);
      expect(result.failed).toBe(0);
      expect(cm.length).toBe(0);
    });

    it('returns immediately for empty queue', async () => {
      const cm = new CommandManager();
      const result = await cm.executeAll();
      expect(result.executed).toBe(0);
      expect(result.success).toBe(true);
    });

    it('continues on command failure', async () => {
      const cm = new CommandManager();
      const order: number[] = [];
      cm.add({ name: 'ok', execute: async () => { order.push(1); } });
      cm.add({ name: 'fail', execute: async () => { throw new Error('boom'); } });
      cm.add({ name: 'ok2', execute: async () => { order.push(2); } });

      const result = await cm.executeAll();
      expect(order).toEqual([1, 2]);
      expect(result.success).toBe(false);
      expect(result.executed).toBe(2);
      expect(result.failed).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].name).toBe('fail');
      expect(result.errors[0].error).toContain('boom');
    });

    it('reports progress after each command', async () => {
      const cm = new CommandManager();
      cm.add({ name: 'a', execute: async () => {} });
      cm.add({ name: 'b', execute: async () => {} });
      cm.add({ name: 'c', execute: async () => {} });

      const progress: { current: number; total: number }[] = [];
      await cm.executeAll((current, total) => {
        progress.push({ current, total });
      });

      expect(progress).toEqual([
        { current: 1, total: 3 },
        { current: 2, total: 3 },
        { current: 3, total: 3 },
      ]);
    });

    it('reports progress even when commands fail', async () => {
      const cm = new CommandManager();
      cm.add({ name: 'ok', execute: async () => {} });
      cm.add({ name: 'fail', execute: async () => { throw new Error('err'); } });
      cm.add({ name: 'ok2', execute: async () => {} });

      const progress: { current: number; total: number }[] = [];
      await cm.executeAll((current, total) => {
        progress.push({ current, total });
      });

      expect(progress).toHaveLength(3);
      expect(progress[1].current).toBe(2);
      expect(progress[2].current).toBe(3);
    });

    it('clears queue after execution', async () => {
      const cm = new CommandManager();
      cm.add({ name: 'a', execute: async () => {} });
      await cm.executeAll();
      expect(cm.length).toBe(0);
    });

    it('handles async commands with varying durations', async () => {
      const cm = new CommandManager();
      const order: number[] = [];
      cm.add({ name: 'slow', execute: async () => { await new Promise(r => setTimeout(r, 10)); order.push(1); } });
      cm.add({ name: 'fast', execute: async () => { order.push(2); } });

      const result = await cm.executeAll();
      expect(order).toEqual([1, 2]);
      expect(result.executed).toBe(2);
    });
  });

  describe('multiple executions', () => {
    it('rejects stale commands from previous execution', async () => {
      const cm = new CommandManager();
      cm.add({ name: 'a', execute: async () => {} });
      await cm.executeAll();

      cm.add({ name: 'b', execute: async () => {} });
      expect(cm.length).toBe(1);

      const result = await cm.executeAll();
      expect(result.executed).toBe(1);
    });
  });
});

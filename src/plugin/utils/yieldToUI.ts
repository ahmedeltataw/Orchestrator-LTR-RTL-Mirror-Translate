export function yieldToUI(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export async function yieldAfterBatch<T>(
  items: T[],
  batchSize: number,
  fn: (item: T, index: number) => void,
): Promise<void> {
  for (let i = 0; i < items.length; i++) {
    fn(items[i], i);
    if ((i + 1) % batchSize === 0) {
      await yieldToUI();
    }
  }
}

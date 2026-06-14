import { isNodeValid } from './nodeUtils';
import { yieldToUI } from './yieldToUI';

export async function walkSceneNodesAsync(
  nodes: readonly SceneNode[],
  visit: (node: SceneNode) => void,
  yieldEvery = 50,
): Promise<void> {
  let count = 0;
  const stack = [...nodes];
  while (stack.length > 0) {
    const node = stack.shift()!;
    if (!isNodeValid(node)) continue;
    visit(node);
    if ('children' in node) {
      const children = [...(node.children as SceneNode[])];
      stack.unshift(...children);
    }
    count++;
    if (count % yieldEvery === 0) {
      await yieldToUI();
    }
  }
}

export function isNodeValid(node: SceneNode | null | undefined): boolean {
  if (!node) return false;
  try {
    return !node.removed && node.parent !== null;
  } catch {
    return false;
  }
}

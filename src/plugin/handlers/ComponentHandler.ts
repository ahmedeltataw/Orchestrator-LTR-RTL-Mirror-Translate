import type { FigNode } from '../../shared/types/FigNode';

export class ComponentHandler {

  shouldMirrorProperty(
    propertyName: string,
    node: FigNode,
  ): boolean {
    if (node.type !== 'INSTANCE') return true;
    return !node.overriddenProperties?.includes(propertyName);
  }
}

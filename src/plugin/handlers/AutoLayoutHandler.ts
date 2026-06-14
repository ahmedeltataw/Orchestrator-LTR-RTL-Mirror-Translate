import type {
  AutoLayoutNode,
  MirrorResult,
} from '../../shared/types/PluginTypes';
import { MirrorEngine } from '../engines/MirrorEngine';

export class AutoLayoutHandler {
  constructor(
    private mirrorEngine: MirrorEngine,
  ) {}

  mirrorAutoLayoutNode(node: AutoLayoutNode): MirrorResult<AutoLayoutNode> {
    const mirroredProps = this.mirrorEngine.mirrorAutoLayout(node);
    if (mirroredProps === node) {
      return { original: node, mirrored: node, changed: false };
    }
    const withCounter = this.mirrorCounterAxisAlignment({
      ...node,
      ...mirroredProps,
    });
    const changed = withCounter !== node;
    return { original: node, mirrored: withCounter, changed };
  }

  mirrorCounterAxisAlignment(node: AutoLayoutNode): AutoLayoutNode {
    if (node.layoutMode !== 'VERTICAL') return node;
    const align = node.counterAxisAlignItems;
    if (align === 'MIN') return { ...node, counterAxisAlignItems: 'MAX' };
    if (align === 'MAX') return { ...node, counterAxisAlignItems: 'MIN' };
    return node;
  }
}

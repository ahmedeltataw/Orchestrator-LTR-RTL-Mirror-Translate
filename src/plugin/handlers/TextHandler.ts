import type {
  MirrorResult,
  TextNode,
} from '../../shared/types/PluginTypes';
import { MirrorEngine } from '../engines/MirrorEngine';
import { DirectionEngine } from '../engines/DirectionEngine';

export class TextHandler {
  constructor(
    private mirrorEngine: MirrorEngine,
    private directionEngine: DirectionEngine,
  ) {}

  mirrorTextAlignment(node: TextNode): MirrorResult<TextNode> {
    const { textAlignHorizontal } = node;
    if (!this.shouldProcessTextAlignment(node)) {
      return { original: node, mirrored: node, changed: false };
    }
    const target = this.directionEngine.getTargetDirection(
      this.mirrorEngine.getDirection(),
    );
    const targetAlign = this.directionEngine.mapToTextAlignment(target);
    if (textAlignHorizontal === targetAlign) {
      return { original: node, mirrored: node, changed: false };
    }
    return {
      original: node,
      mirrored: { ...node, textAlignHorizontal: targetAlign },
      changed: true,
    };
  }

  shouldProcessTextAlignment(node: TextNode): boolean {
    const { textAlignHorizontal } = node;
    return (
      textAlignHorizontal === 'LEFT' ||
      textAlignHorizontal === 'RIGHT'
    );
  }

  mirrorTextNode(node: TextNode): MirrorResult<TextNode> {
    return this.mirrorTextAlignment(node);
  }
}

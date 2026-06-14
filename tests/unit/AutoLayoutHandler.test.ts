import { AutoLayoutHandler } from '../../src/plugin/handlers/AutoLayoutHandler';
import { MirrorEngine } from '../../src/plugin/engines/MirrorEngine';
import type { AutoLayoutNode } from '../../src/shared/types/PluginTypes';

describe('AutoLayoutHandler', () => {
  const baseNode: AutoLayoutNode = {
    layoutMode: 'HORIZONTAL',
    primaryAxisAlignItems: 'MIN',
    counterAxisAlignItems: 'MIN',
    paddingLeft: 16,
    paddingRight: 32,
    paddingTop: 8,
    paddingBottom: 8,
    itemSpacing: 10,
    layoutWrap: 'NO_WRAP',
    primaryAxisSizingMode: 'FIXED',
    counterAxisSizingMode: 'FIXED',
  };

  describe('ltr-to-rtl handler', () => {
    const mirrorEngine = new MirrorEngine('ltr-to-rtl');
    const handler = new AutoLayoutHandler(mirrorEngine);

    describe('mirrorAutoLayoutNode', () => {
      it('mirrors main axis alignment and padding', () => {
        const result = handler.mirrorAutoLayoutNode(baseNode);
        expect(result.mirrored.primaryAxisAlignItems).toBe('MAX');
        expect(result.mirrored.paddingLeft).toBe(32);
        expect(result.mirrored.paddingRight).toBe(16);
      });

      it('reports changed=true when properties differ', () => {
        const result = handler.mirrorAutoLayoutNode(baseNode);
        expect(result.changed).toBe(true);
      });

      it('reports changed=false for NONE layout', () => {
        const node: AutoLayoutNode = {
          ...baseNode,
          layoutMode: 'NONE',
        };
        const result = handler.mirrorAutoLayoutNode(node);
        expect(result.changed).toBe(false);
      });

      it('preserves counter-axis vertical alignment for HORIZONTAL layout', () => {
        const result = handler.mirrorAutoLayoutNode(baseNode);
        expect(result.mirrored.counterAxisAlignItems).toBe('MIN');
      });

      it('preserves sizing modes and wrap', () => {
        const result = handler.mirrorAutoLayoutNode(baseNode);
        expect(result.mirrored.primaryAxisSizingMode).toBe('FIXED');
        expect(result.mirrored.counterAxisSizingMode).toBe('FIXED');
        expect(result.mirrored.layoutWrap).toBe('NO_WRAP');
      });
    });

    describe('mirrorCounterAxisAlignment', () => {
      it('flips MIN to MAX for VERTICAL layout', () => {
        const node: AutoLayoutNode = { ...baseNode, layoutMode: 'VERTICAL', counterAxisAlignItems: 'MIN' };
        const result = handler.mirrorCounterAxisAlignment(node);
        expect(result.counterAxisAlignItems).toBe('MAX');
      });

      it('flips MAX to MIN for VERTICAL layout', () => {
        const node: AutoLayoutNode = { ...baseNode, layoutMode: 'VERTICAL', counterAxisAlignItems: 'MAX' };
        const result = handler.mirrorCounterAxisAlignment(node);
        expect(result.counterAxisAlignItems).toBe('MIN');
      });

      it('keeps CENTER unchanged for VERTICAL layout', () => {
        const node: AutoLayoutNode = { ...baseNode, layoutMode: 'VERTICAL', counterAxisAlignItems: 'CENTER' };
        const result = handler.mirrorCounterAxisAlignment(node);
        expect(result.counterAxisAlignItems).toBe('CENTER');
      });

      it('keeps BASELINE unchanged for VERTICAL layout', () => {
        const node: AutoLayoutNode = { ...baseNode, layoutMode: 'VERTICAL', counterAxisAlignItems: 'BASELINE' };
        const result = handler.mirrorCounterAxisAlignment(node);
        expect(result.counterAxisAlignItems).toBe('BASELINE');
      });

      it('returns same node for HORIZONTAL layout', () => {
        const node: AutoLayoutNode = { ...baseNode, layoutMode: 'HORIZONTAL', counterAxisAlignItems: 'MIN' };
        const result = handler.mirrorCounterAxisAlignment(node);
        expect(result).toBe(node);
      });

      it('returns same node for NONE layout', () => {
        const node: AutoLayoutNode = { ...baseNode, layoutMode: 'NONE', counterAxisAlignItems: 'MIN' };
        const result = handler.mirrorCounterAxisAlignment(node);
        expect(result).toBe(node);
      });
    });
  });

});

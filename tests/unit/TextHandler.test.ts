import { TextHandler } from '../../src/plugin/handlers/TextHandler';
import { MirrorEngine } from '../../src/plugin/engines/MirrorEngine';
import { DirectionEngine } from '../../src/plugin/engines/DirectionEngine';
import type { TextNode } from '../../src/shared/types/PluginTypes';

describe('TextHandler', () => {
  const baseNode: TextNode = {
    textAlignHorizontal: 'LEFT',
    textAutoResize: 'WIDTH_AND_HEIGHT',
  };

  describe('ltr-to-rtl', () => {
    const mirrorEngine = new MirrorEngine('ltr-to-rtl');
    const directionEngine = new DirectionEngine();
    const handler = new TextHandler(mirrorEngine, directionEngine);

    describe('mirrorTextAlignment', () => {
      it('flips LEFT to RIGHT', () => {
        const result = handler.mirrorTextAlignment(baseNode);
        expect(result.mirrored.textAlignHorizontal).toBe('RIGHT');
        expect(result.changed).toBe(true);
      });

      it('keeps RIGHT unchanged (already matches target)', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'RIGHT',
        };
        const result = handler.mirrorTextAlignment(node);
        expect(result.mirrored.textAlignHorizontal).toBe('RIGHT');
        expect(result.changed).toBe(false);
      });

      it('keeps CENTER unchanged', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'CENTER',
        };
        const result = handler.mirrorTextAlignment(node);
        expect(result.mirrored.textAlignHorizontal).toBe('CENTER');
        expect(result.changed).toBe(false);
      });

      it('keeps JUSTIFIED unchanged', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'JUSTIFIED',
        };
        const result = handler.mirrorTextAlignment(node);
        expect(result.mirrored.textAlignHorizontal).toBe('JUSTIFIED');
        expect(result.changed).toBe(false);
      });

      it('reports changed=false when alignment already matches target', () => {
        const result = handler.mirrorTextAlignment({
          ...baseNode,
          textAlignHorizontal: 'RIGHT',
        });
        const second = handler.mirrorTextAlignment(result.mirrored);
        expect(second.changed).toBe(false);
      });

      it('preserves textAutoResize during flip', () => {
        const result = handler.mirrorTextAlignment(baseNode);
        expect(result.mirrored.textAutoResize).toBe('WIDTH_AND_HEIGHT');
      });
    });

    describe('shouldProcessTextAlignment', () => {
      it('returns true for LEFT', () => {
        expect(handler.shouldProcessTextAlignment(baseNode)).toBe(true);
      });

      it('returns true for RIGHT', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'RIGHT',
        };
        expect(handler.shouldProcessTextAlignment(node)).toBe(true);
      });

      it('returns false for CENTER', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'CENTER',
        };
        expect(handler.shouldProcessTextAlignment(node)).toBe(false);
      });

      it('returns false for JUSTIFIED', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'JUSTIFIED',
        };
        expect(handler.shouldProcessTextAlignment(node)).toBe(false);
      });
    });

    describe('mirrorTextNode', () => {
      it('delegates to mirrorTextAlignment', () => {
        const result = handler.mirrorTextNode(baseNode);
        expect(result.mirrored.textAlignHorizontal).toBe('RIGHT');
        expect(result.changed).toBe(true);
      });
    });
  });

  describe('rtl-to-ltr', () => {
    const mirrorEngine = new MirrorEngine('rtl-to-ltr');
    const directionEngine = new DirectionEngine();
    const handler = new TextHandler(mirrorEngine, directionEngine);

    describe('mirrorTextAlignment', () => {
      it('flips RIGHT to LEFT', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'RIGHT',
        };
        const result = handler.mirrorTextAlignment(node);
        expect(result.mirrored.textAlignHorizontal).toBe('LEFT');
        expect(result.changed).toBe(true);
      });

      it('keeps LEFT unchanged (already matches target)', () => {
        const result = handler.mirrorTextAlignment(baseNode);
        expect(result.mirrored.textAlignHorizontal).toBe('LEFT');
        expect(result.changed).toBe(false);
      });

      it('keeps CENTER unchanged', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'CENTER',
        };
        const result = handler.mirrorTextAlignment(node);
        expect(result.changed).toBe(false);
      });
    });

    describe('shouldProcessTextAlignment', () => {
      it('returns true for LEFT', () => {
        expect(handler.shouldProcessTextAlignment(baseNode)).toBe(true);
      });
    });

    describe('mirrorTextNode', () => {
      it('flips RIGHT to LEFT', () => {
        const node: TextNode = {
          ...baseNode,
          textAlignHorizontal: 'RIGHT',
        };
        const result = handler.mirrorTextNode(node);
        expect(result.mirrored.textAlignHorizontal).toBe('LEFT');
        expect(result.changed).toBe(true);
      });

      it('keeps LEFT unchanged (already matches target)', () => {
        const result = handler.mirrorTextNode(baseNode);
        expect(result.mirrored.textAlignHorizontal).toBe('LEFT');
        expect(result.changed).toBe(false);
      });
    });
  });
});

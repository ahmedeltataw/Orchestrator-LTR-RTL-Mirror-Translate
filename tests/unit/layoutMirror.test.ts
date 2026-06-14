import {
  flipAxisAlignment,
  flipConstraint,
  mirrorEffects,
} from '../../src/plugin/utils/layoutMirror';
import { isAutoLayoutFrame } from '../../src/plugin/traversal/NodeClassifier';

function mockNode(overrides: Record<string, unknown> = {}): any {
  return { type: 'FRAME', width: 200, height: 100, ...overrides };
}

describe('layoutMirror', () => {
  describe('flipAxisAlignment', () => {
    it('flips MIN to MAX', () => {
      expect(flipAxisAlignment('MIN')).toBe('MAX');
    });

    it('flips MAX to MIN', () => {
      expect(flipAxisAlignment('MAX')).toBe('MIN');
    });

    it('keeps CENTER unchanged', () => {
      expect(flipAxisAlignment('CENTER')).toBe('CENTER');
    });

    it('keeps SPACE_BETWEEN unchanged', () => {
      expect(flipAxisAlignment('SPACE_BETWEEN')).toBe('SPACE_BETWEEN');
    });
  });

  describe('flipConstraint', () => {
    it('flips MIN to MAX', () => {
      expect(flipConstraint('MIN')).toBe('MAX');
    });

    it('flips MAX to MIN', () => {
      expect(flipConstraint('MAX')).toBe('MIN');
    });

    it('keeps STRETCH unchanged', () => {
      expect(flipConstraint('STRETCH')).toBe('STRETCH');
    });

    it('keeps CENTER unchanged', () => {
      expect(flipConstraint('CENTER')).toBe('CENTER');
    });

    it('keeps SCALE unchanged', () => {
      expect(flipConstraint('SCALE')).toBe('SCALE');
    });
  });

  describe('isAutoLayoutFrame', () => {
    it('returns true for HORIZONTAL layout', () => {
      expect(isAutoLayoutFrame(mockNode({ type: 'FRAME', layoutMode: 'HORIZONTAL' }))).toBe(true);
    });

    it('returns true for VERTICAL layout', () => {
      expect(isAutoLayoutFrame(mockNode({ type: 'FRAME', layoutMode: 'VERTICAL' }))).toBe(true);
    });

    it('returns false for NONE layout', () => {
      expect(isAutoLayoutFrame(mockNode({ type: 'FRAME', layoutMode: 'NONE' }))).toBe(false);
    });

    it('returns false when layoutMode is missing', () => {
      expect(isAutoLayoutFrame(mockNode({ type: 'FRAME' }))).toBe(false);
    });
  });

  describe('mirrorEffects', () => {
    it('negates DROP_SHADOW offset x', () => {
      const node = mockNode({
        effects: [{ type: 'DROP_SHADOW', offset: { x: 4, y: 4 }, radius: 8 } as any],
      });
      mirrorEffects(node);
      expect(node.effects[0].offset.x).toBe(-4);
      expect(node.effects[0].offset.y).toBe(4);
    });

    it('negates INNER_SHADOW offset x', () => {
      const node = mockNode({
        effects: [{ type: 'INNER_SHADOW', offset: { x: -2, y: 3 }, radius: 4 } as any],
      });
      mirrorEffects(node);
      expect(node.effects[0].offset.x).toBe(2);
    });

    it('leaves LAYER_BLUR unchanged', () => {
      const node = mockNode({
        effects: [{ type: 'LAYER_BLUR', radius: 4 } as any],
      });
      mirrorEffects(node);
      expect(node.effects[0].radius).toBe(4);
    });

    it('leaves BACKGROUND_BLUR unchanged', () => {
      const node = mockNode({
        effects: [{ type: 'BACKGROUND_BLUR', radius: 4 } as any],
      });
      mirrorEffects(node);
      expect(node.effects[0].radius).toBe(4);
    });

    it('handles empty effects array', () => {
      const node = mockNode({ effects: [] });
      mirrorEffects(node);
      expect(node.effects).toEqual([]);
    });

    it('handles node without effects property', () => {
      const node = mockNode({});
      delete node.effects;
      mirrorEffects(node);
    });
  });
});

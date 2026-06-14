import { ComponentHandler } from '../../src/plugin/handlers/ComponentHandler';
import type { FigNode } from '../../src/shared/types/FigNode';

describe('ComponentHandler', () => {
  const handler = new ComponentHandler();

  const instanceNode: FigNode = {
    type: 'INSTANCE',
    overriddenProperties: ['textAlignHorizontal'],
  };

  const frameNode: FigNode = {
    type: 'FRAME',
    overriddenProperties: [],
  };

  describe('shouldMirrorProperty', () => {
    it('returns false for textAlignHorizontal on INSTANCE when overridden', () => {
      expect(handler.shouldMirrorProperty('textAlignHorizontal', instanceNode)).toBe(false);
    });

    it('returns true for layoutMode on INSTANCE when not overridden', () => {
      expect(handler.shouldMirrorProperty('layoutMode', instanceNode)).toBe(true);
    });

    it('returns true for any property on FRAME', () => {
      expect(handler.shouldMirrorProperty('textAlignHorizontal', frameNode)).toBe(true);
      expect(handler.shouldMirrorProperty('layoutMode', frameNode)).toBe(true);
    });

    it('returns true for any property on GROUP', () => {
      const group: FigNode = { type: 'GROUP', overriddenProperties: [] };
      expect(handler.shouldMirrorProperty('paddingLeft', group)).toBe(true);
    });

    it('returns false for overridden layoutMode on INSTANCE', () => {
      const node: FigNode = {
        type: 'INSTANCE',
        overriddenProperties: ['layoutMode'],
      };
      expect(handler.shouldMirrorProperty('layoutMode', node)).toBe(false);
    });
  });
});

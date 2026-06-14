import { MirrorEngine } from '../../src/plugin/engines/MirrorEngine';
import type {
  NodeGeometry,
  AutoLayoutProperties,
} from '../../src/shared/types/PluginTypes';

describe('MirrorEngine', () => {
  const engine = new MirrorEngine('ltr-to-rtl');

  describe('mirrorPosition', () => {
    it('mirrors node at x=0 to the far right', () => {
      expect(engine.mirrorPosition(0, 100, 400)).toBe(300);
    });

    it('leaves centered node in same position', () => {
      expect(engine.mirrorPosition(150, 100, 400)).toBe(150);
    });

    it('mirrors node at far right to x=0', () => {
      expect(engine.mirrorPosition(300, 100, 400)).toBe(0);
    });

    it('handles zero-width node', () => {
      expect(engine.mirrorPosition(50, 0, 200)).toBe(150);
    });

    it('handles full-width node', () => {
      expect(engine.mirrorPosition(0, 400, 400)).toBe(0);
    });

    it('handles fractional positions', () => {
      expect(engine.mirrorPosition(10.5, 30.2, 200)).toBeCloseTo(159.3);
    });

    it('handles zero container width', () => {
      expect(engine.mirrorPosition(0, 100, 0)).toBe(-100);
    });

    it('handles node wider than container', () => {
      expect(engine.mirrorPosition(10, 300, 200)).toBe(-110);
    });
  });

  describe('mirrorChildrenPositions', () => {
    it('mirrors all children within container', () => {
      const children: NodeGeometry[] = [
        { x: 0, y: 0, width: 100, height: 50 },
        { x: 200, y: 0, width: 100, height: 50 },
      ];
      const result = engine.mirrorChildrenPositions(children, 400);
      expect(result[0].x).toBe(300);
      expect(result[1].x).toBe(100);
    });

    it('preserves y and dimensions', () => {
      const children: NodeGeometry[] = [
        { x: 0, y: 20, width: 80, height: 60 },
      ];
      const result = engine.mirrorChildrenPositions(children, 200);
      expect(result[0].y).toBe(20);
      expect(result[0].width).toBe(80);
      expect(result[0].height).toBe(60);
    });

    it('returns empty array for no children', () => {
      const result = engine.mirrorChildrenPositions([], 400);
      expect(result).toEqual([]);
    });
  });

  describe('flipAlignment', () => {
    it('flips MIN to MAX', () => {
      expect(engine.flipAlignment('MIN')).toBe('MAX');
    });

    it('flips MAX to MIN', () => {
      expect(engine.flipAlignment('MAX')).toBe('MIN');
    });

    it('keeps CENTER unchanged', () => {
      expect(engine.flipAlignment('CENTER')).toBe('CENTER');
    });

    it('keeps SPACE_BETWEEN unchanged', () => {
      expect(engine.flipAlignment('SPACE_BETWEEN')).toBe('SPACE_BETWEEN');
    });
  });

  describe('mirrorAutoLayout', () => {
    it('mirrors horizontal layout', () => {
      const layout: AutoLayoutProperties = {
        layoutMode: 'HORIZONTAL',
        primaryAxisAlignItems: 'MIN',
        paddingLeft: 16,
        paddingRight: 32,
        paddingTop: 8,
        paddingBottom: 8,
        itemSpacing: 10,
      };
      const result = engine.mirrorAutoLayout(layout);
      expect(result.primaryAxisAlignItems).toBe('MAX');
      expect(result.paddingLeft).toBe(32);
      expect(result.paddingRight).toBe(16);
    });

    it('mirrors vertical layout padding only', () => {
      const layout: AutoLayoutProperties = {
        layoutMode: 'VERTICAL',
        primaryAxisAlignItems: 'MIN',
        paddingLeft: 16,
        paddingRight: 32,
        paddingTop: 8,
        paddingBottom: 8,
        itemSpacing: 10,
      };
      const result = engine.mirrorAutoLayout(layout);
      expect(result.primaryAxisAlignItems).toBe('MIN');
      expect(result.paddingLeft).toBe(32);
      expect(result.paddingRight).toBe(16);
      expect(result.paddingTop).toBe(8);
      expect(result.paddingBottom).toBe(8);
    });

    it('returns unchanged for NONE layout', () => {
      const layout: AutoLayoutProperties = {
        layoutMode: 'NONE',
        primaryAxisAlignItems: 'MIN',
        paddingLeft: 16,
        paddingRight: 32,
        paddingTop: 8,
        paddingBottom: 8,
        itemSpacing: 10,
      };
      const result = engine.mirrorAutoLayout(layout);
      expect(result).toBe(layout);
    });

    it('mirrors WRAP layout like regular HORIZONTAL', () => {
      const layout: AutoLayoutProperties = {
        layoutMode: 'HORIZONTAL',
        layoutWrap: 'WRAP',
        primaryAxisAlignItems: 'MIN',
        paddingLeft: 16,
        paddingRight: 32,
        paddingTop: 8,
        paddingBottom: 8,
        itemSpacing: 10,
      };
      const result = engine.mirrorAutoLayout(layout);
      expect(result.primaryAxisAlignItems).toBe('MAX');
      expect(result.paddingLeft).toBe(32);
      expect(result.paddingRight).toBe(16);
    });

    it('mirrors WRAP layout with MAX alignment to MIN', () => {
      const layout: AutoLayoutProperties = {
        layoutMode: 'HORIZONTAL',
        layoutWrap: 'WRAP',
        primaryAxisAlignItems: 'MAX',
        paddingLeft: 32,
        paddingRight: 16,
        paddingTop: 8,
        paddingBottom: 8,
        itemSpacing: 10,
      };
      const result = engine.mirrorAutoLayout(layout);
      expect(result.primaryAxisAlignItems).toBe('MIN');
      expect(result.paddingLeft).toBe(16);
      expect(result.paddingRight).toBe(32);
    });
  });

  describe('shouldReverseChildren', () => {
    it('returns true for HORIZONTAL layout', () => {
      expect(engine.shouldReverseChildren('HORIZONTAL')).toBe(true);
    });

    it('returns false for VERTICAL layout', () => {
      expect(engine.shouldReverseChildren('VERTICAL')).toBe(false);
    });

    it('returns false for NONE layout', () => {
      expect(engine.shouldReverseChildren('NONE')).toBe(false);
    });
  });

  describe('flipConstraint', () => {
    it('flips MIN to MAX', () => {
      expect(engine.flipConstraint('MIN')).toBe('MAX');
    });

    it('flips MAX to MIN', () => {
      expect(engine.flipConstraint('MAX')).toBe('MIN');
    });

    it('keeps STRETCH unchanged', () => {
      expect(engine.flipConstraint('STRETCH')).toBe('STRETCH');
    });

    it('keeps CENTER unchanged', () => {
      expect(engine.flipConstraint('CENTER')).toBe('CENTER');
    });

    it('keeps SCALE unchanged', () => {
      expect(engine.flipConstraint('SCALE')).toBe('SCALE');
    });
  });

  describe('direction', () => {
    it('stores direction from constructor', () => {
      const rtlEngine = new MirrorEngine('rtl-to-ltr');
      expect(rtlEngine.getDirection()).toBe('rtl-to-ltr');

      const ltrEngine = new MirrorEngine('ltr-to-rtl');
      expect(ltrEngine.getDirection()).toBe('ltr-to-rtl');
    });
  });
});

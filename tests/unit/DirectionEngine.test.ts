import { DirectionEngine } from '../../src/plugin/engines/DirectionEngine';

describe('DirectionEngine', () => {
  const engine = new DirectionEngine();

  describe('getTargetDirection', () => {
    it('maps ltr-to-rtl to RTL', () => {
      expect(engine.getTargetDirection('ltr-to-rtl')).toBe('RTL');
    });

    it('maps rtl-to-ltr to LTR', () => {
      expect(engine.getTargetDirection('rtl-to-ltr')).toBe('LTR');
    });
  });

  describe('mapToTextAlignment', () => {
    it('maps RTL to RIGHT', () => {
      expect(engine.mapToTextAlignment('RTL')).toBe('RIGHT');
    });

    it('maps LTR to LEFT', () => {
      expect(engine.mapToTextAlignment('LTR')).toBe('LEFT');
    });
  });
});

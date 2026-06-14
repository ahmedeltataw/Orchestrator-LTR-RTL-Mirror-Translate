import { QualityValidator } from '../../src/plugin/quality/QualityValidator';
import type { ValidationConfig, ValidatedContainer, ValidatedTextNode } from '../../src/shared/types/QualityTypes';

const validator = new QualityValidator();

function text(
  overrides: Partial<ValidatedTextNode> = {},
): ValidatedTextNode {
  return {
    text: 'Hello',
    font: { family: 'Inter', style: 'Regular' },
    autoResize: 'WIDTH_AND_HEIGHT',
    ...overrides,
  };
}

function child(
  overrides: Partial<{ x: number; y: number; width: number; height: number }> = {},
) {
  return { x: 0, y: 0, width: 50, height: 20, ...overrides };
}

function container(
  children: ReturnType<typeof child>[],
  overrides: Partial<ValidatedContainer> = {},
): ValidatedContainer {
  return {
    children,
    width: 200,
    height: 200,
    ...overrides,
  };
}

describe('QualityValidator', () => {
  describe('missing-glyphs check', () => {
    it('flags Arabic text with non-supporting font', () => {
      const config: ValidationConfig = {
        textNodes: [text({ text: 'مرحبا', font: { family: 'Inter', style: 'Regular' } })],
        containers: [],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'missing-glyphs')).toBe(true);
      expect(report.hasIssues).toBe(true);
    });

    it('passes Arabic text with supporting font', () => {
      const config: ValidationConfig = {
        textNodes: [text({ text: 'مرحبا', font: { family: 'Noto Sans Arabic', style: 'Regular' } })],
        containers: [],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'missing-glyphs')).toBe(false);
    });

    it('passes English text with any font', () => {
      const config: ValidationConfig = {
        textNodes: [text({ text: 'Hello', font: { family: 'Inter', style: 'Regular' } })],
        containers: [],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'missing-glyphs')).toBe(false);
    });
  });

  describe('auto-resize check', () => {
    it('flags text node without WIDTH_AND_HEIGHT', () => {
      const config: ValidationConfig = {
        textNodes: [text({ autoResize: 'NONE' })],
        containers: [],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'auto-resize')).toBe(true);
    });

    it('passes text node with WIDTH_AND_HEIGHT', () => {
      const config: ValidationConfig = {
        textNodes: [text({ autoResize: 'WIDTH_AND_HEIGHT' })],
        containers: [],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'auto-resize')).toBe(false);
    });

    it('flags HEIGHT as missing auto-resize', () => {
      const config: ValidationConfig = {
        textNodes: [text({ autoResize: 'HEIGHT' })],
        containers: [],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'auto-resize')).toBe(true);
    });
  });

  describe('child-overlap check', () => {
    it('flags overlapping children', () => {
      const config: ValidationConfig = {
        textNodes: [],
        containers: [container([
          child({ x: 0, y: 0, width: 100, height: 50 }),
          child({ x: 50, y: 0, width: 100, height: 50 }),
        ])],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'child-overlap')).toBe(true);
    });

    it('passes non-overlapping children', () => {
      const config: ValidationConfig = {
        textNodes: [],
        containers: [container([
          child({ x: 0, y: 0, width: 80, height: 50 }),
          child({ x: 100, y: 0, width: 80, height: 50 }),
        ])],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'child-overlap')).toBe(false);
    });

    it('passes single child (no overlap possible)', () => {
      const config: ValidationConfig = {
        textNodes: [],
        containers: [container([child()])],
      };
      const report = validator.validate(config);
      expect(report.issues.length).toBe(0);
    });
  });

  describe('child-out-of-bounds check', () => {
    it('flags child extending past container right edge', () => {
      const config: ValidationConfig = {
        textNodes: [],
        containers: [container([
          child({ x: 180, width: 30 }),
        ], { width: 200 })],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'child-out-of-bounds')).toBe(true);
    });

    it('flags child with negative x position', () => {
      const config: ValidationConfig = {
        textNodes: [],
        containers: [container([child({ x: -5 })])],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'child-out-of-bounds')).toBe(true);
    });

    it('passes child within bounds', () => {
      const config: ValidationConfig = {
        textNodes: [],
        containers: [container([
          child({ x: 10, y: 10, width: 50, height: 30 }),
        ], { width: 200, height: 200 })],
      };
      const report = validator.validate(config);
      expect(report.issues.some((i) => i.type === 'child-out-of-bounds')).toBe(false);
    });
  });

  describe('validate score and totals', () => {
    it('returns score of 100 for perfect config', () => {
      const config: ValidationConfig = {
        textNodes: [text(), text()],
        containers: [container([child()])],
      };
      const report = validator.validate(config);
      expect(report.score).toBe(100);
      expect(report.totalChecked).toBe(3);
      expect(report.hasIssues).toBe(false);
    });

    it('returns score of 0 when all items have issues', () => {
      const config: ValidationConfig = {
        textNodes: [
          text({ text: 'مرحبا', font: { family: 'Inter', style: 'Regular' }, autoResize: 'NONE' }),
        ],
        containers: [container([
          child({ x: 0, y: 0, width: 100, height: 50 }),
          child({ x: 50, y: 0, width: 100, height: 50 }),
        ])],
      };
      const report = validator.validate(config);
      expect(report.score).toBe(0);
      expect(report.hasIssues).toBe(true);
    });

    it('handles empty config', () => {
      const report = validator.validate({ textNodes: [], containers: [] });
      expect(report.score).toBe(100);
      expect(report.issues.length).toBe(0);
      expect(report.totalChecked).toBe(0);
    });

    it('severity weighting: warning penalizes less than error', () => {
      const warningOnly = validator.validate({
        textNodes: [text({ autoResize: 'NONE' })],
        containers: [],
      });
      const errorOnly = validator.validate({
        textNodes: [text({ text: 'مرحبا', font: { family: 'Inter', style: 'Regular' } })],
        containers: [],
      });
      expect(warningOnly.score).toBeGreaterThan(errorOnly.score);
    });
  });
});

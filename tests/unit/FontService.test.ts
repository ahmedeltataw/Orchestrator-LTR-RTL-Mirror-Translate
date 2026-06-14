import { FontService } from '../../src/plugin/services/FontService';
import type { FontMapping, FontName } from '../../src/shared/types/FontTypes';
import { textContainsArabic } from '../../src/shared/utils/text';

const defaultMapping: FontMapping = { arabic: null, english: null };
const mappedMapping: FontMapping = {
  arabic: { family: 'Cairo', style: 'Regular' },
  english: null,
};

describe('FontService', () => {
  describe('textContainsArabic', () => {
    it('returns true for pure Arabic text', () => {
      expect(textContainsArabic('مرحبا بالعالم')).toBe(true);
    });

    it('returns false for English text', () => {
      expect(textContainsArabic('Hello World')).toBe(false);
    });

    it('returns true for mixed Arabic and English', () => {
      expect(textContainsArabic('Hello مرحبا')).toBe(true);
    });

    it('returns false for empty string', () => {
      expect(textContainsArabic('')).toBe(false);
    });

    it('returns false for numbers and punctuation', () => {
      expect(textContainsArabic('12345!@#$%')).toBe(false);
    });

    it('handles single Arabic character', () => {
      expect(textContainsArabic('ا')).toBe(true);
    });

    it('handles Arabic Presentation Forms-B (fe70-feff)', () => {
      expect(textContainsArabic('\uFEDF\uFEE0')).toBe(true);
    });
  });

  describe('hasGlyphSupport', () => {
    const service = new FontService(defaultMapping);

    it('returns true for English text with any font', () => {
      expect(service.hasGlyphSupport('Hello', { family: 'Inter', style: 'Regular' })).toBe(true);
      expect(service.hasGlyphSupport('Hello', { family: 'Some Obscure Font', style: 'Bold' })).toBe(true);
    });

    it('returns true for Arabic text with known-supporting font', () => {
      expect(service.hasGlyphSupport('مرحبا', { family: 'Arial', style: 'Regular' })).toBe(true);
      expect(service.hasGlyphSupport('مرحبا', { family: 'Noto Sans Arabic', style: 'Regular' })).toBe(true);
      expect(service.hasGlyphSupport('مرحبا', { family: 'Cairo', style: 'Bold' })).toBe(true);
      expect(service.hasGlyphSupport('مرحبا', { family: 'Tajawal', style: 'Medium' })).toBe(true);
    });

    it('returns false for Arabic text with non-supporting font', () => {
      expect(service.hasGlyphSupport('مرحبا', { family: 'Inter', style: 'Regular' })).toBe(false);
      expect(service.hasGlyphSupport('مرحبا', { family: 'Roboto', style: 'Regular' })).toBe(false);
      expect(service.hasGlyphSupport('مرحبا', { family: 'Helvetica Neue', style: 'Regular' })).toBe(false);
    });

    it('returns true for Arabic text with universal fonts in the known set', () => {
      expect(service.hasGlyphSupport('مرحبا', { family: 'Arial Unicode MS', style: 'Regular' })).toBe(true);
      expect(service.hasGlyphSupport('مرحبا', { family: 'Tahoma', style: 'Regular' })).toBe(true);
    });
  });

  describe('mixed font scenario fallback', () => {
    it('preserves style when resolving fallback font', () => {
      const service = new FontService(defaultMapping);
      const positionZeroFont: FontName = { family: 'Inter', style: 'Bold' };
      const resolution = service.resolveFont(positionZeroFont, 'AR', 'مرحبا بالعالم');
      expect(resolution.changed).toBe(true);
      expect(resolution.font.family).toBe('Noto Sans Arabic');
      expect(resolution.font.style).toBe('Bold');
    });

    it('keeps position-0 font when it already supports Arabic', () => {
      const service = new FontService(defaultMapping);
      const positionZeroFont: FontName = { family: 'Noto Sans Arabic', style: 'Regular' };
      const resolution = service.resolveFont(positionZeroFont, 'AR', 'مرحبا بالعالم');
      expect(resolution.changed).toBe(false);
    });
  });

  describe('resolveFont', () => {
    it('keeps font unchanged for EN target', () => {
      const service = new FontService(defaultMapping);
      const result = service.resolveFont(
        { family: 'Inter', style: 'Regular' },
        'EN',
        'Hello',
      );
      expect(result.changed).toBe(false);
      expect(result.font).toEqual({ family: 'Inter', style: 'Regular' });
    });

    it('keeps font for AR target when font already supports Arabic', () => {
      const service = new FontService(defaultMapping);
      const result = service.resolveFont(
        { family: 'Noto Sans Arabic', style: 'Regular' },
        'AR',
        'مرحبا',
      );
      expect(result.changed).toBe(false);
      expect(result.font.family).toBe('Noto Sans Arabic');
    });

    it('switches to user-mapped Arabic font preserving original style', () => {
      const service = new FontService(mappedMapping);
      const result = service.resolveFont(
        { family: 'Inter', style: 'Bold' },
        'AR',
        'مرحبا',
      );
      expect(result.changed).toBe(true);
      expect(result.font.family).toBe('Cairo');
      expect(result.font.style).toBe('Bold');
    });

    it('falls back to Noto Sans Arabic preserving style when no mapping', () => {
      const service = new FontService(defaultMapping);
      const result = service.resolveFont(
        { family: 'Inter', style: 'SemiBold' },
        'AR',
        'مرحبا',
      );
      expect(result.changed).toBe(true);
      expect(result.font.family).toBe('Noto Sans Arabic');
      expect(result.font.style).toBe('SemiBold');
    });

    it('keeps font for AR target when text contains no Arabic characters', () => {
      const service = new FontService(defaultMapping);
      const result = service.resolveFont(
        { family: 'Inter', style: 'Regular' },
        'AR',
        'Hello World',
      );
      expect(result.changed).toBe(false);
    });

    it('updates mapping via setMapping, preserving original style', () => {
      const service = new FontService(defaultMapping);
      service.setMapping(mappedMapping);
      const result = service.resolveFont(
        { family: 'Inter', style: 'Medium' },
        'AR',
        'مرحبا',
      );
      expect(result.changed).toBe(true);
      expect(result.font.family).toBe('Cairo');
      expect(result.font.style).toBe('Medium');
    });

    it('returns current font unchanged when EN target even with Arabic text', () => {
      const service = new FontService(defaultMapping);
      const result = service.resolveFont(
        { family: 'Inter', style: 'Regular' },
        'EN',
        'مرحبا',
      );
      expect(result.changed).toBe(false);
      expect(result.font.family).toBe('Inter');
    });

    it('applies English font when mapping exists for EN target', () => {
      const engMapping: FontMapping = {
        arabic: null,
        english: { family: 'Inter', style: 'Regular' },
      };
      const service = new FontService(engMapping);
      const result = service.resolveFont(
        { family: 'Cairo', style: 'Regular' },
        'EN',
        'Hello World',
      );
      expect(result.changed).toBe(true);
      expect(result.font.family).toBe('Inter');
    });

    it('keeps current font when no English mapping set for EN target', () => {
      const service = new FontService(defaultMapping);
      const result = service.resolveFont(
        { family: 'Cairo', style: 'Regular' },
        'EN',
        'Hello World',
      );
      expect(result.changed).toBe(false);
      expect(result.font.family).toBe('Cairo');
    });

    it('does not change font if already the target English font', () => {
      const engMapping: FontMapping = {
        arabic: null,
        english: { family: 'Inter', style: 'Regular' },
      };
      const service = new FontService(engMapping);
      const result = service.resolveFont(
        { family: 'Inter', style: 'Regular' },
        'EN',
        'Hello',
      );
      expect(result.changed).toBe(false);
    });

    it('applies Arabic font when mapping exists for AR target, preserving original style', () => {
      const arMapping: FontMapping = {
        arabic: { family: 'Cairo', style: 'Bold' },
        english: null,
      };
      const service = new FontService(arMapping);
      const result = service.resolveFont(
        { family: 'Inter', style: 'Regular' },
        'AR',
        'مرحبا',
      );
      expect(result.changed).toBe(true);
      expect(result.font.family).toBe('Cairo');
      expect(result.font.style).toBe('Regular');
    });

    it('resolveBatch maps all fonts to the configured Arabic mapping', () => {
      const service = new FontService(mappedMapping);
      const fonts: FontName[] = [
        { family: 'Noto Sans Arabic', style: 'Regular' },
        { family: 'Inter', style: 'Bold' },
        { family: 'Arial', style: 'Regular' },
      ];
      const result = service.resolveBatch(fonts, 'AR', 'مرحبا');
      expect(result.size).toBe(3);
      expect(result.get('Inter:Bold')).toEqual({ family: 'Cairo', style: 'Bold' });
    });

    it('resolveBatch returns empty map when all fonts support Arabic', () => {
      const service = new FontService(defaultMapping);
      const fonts: FontName[] = [
        { family: 'Noto Sans Arabic', style: 'Regular' },
        { family: 'Cairo', style: 'Bold' },
      ];
      const result = service.resolveBatch(fonts, 'AR', 'مرحبا');
      expect(result.size).toBe(0);
    });

    it('resolveBatch preserves style and falls back for non-supporting fonts', () => {
      const service = new FontService(defaultMapping);
      const fonts: FontName[] = [
        { family: 'Inter', style: 'SemiBold' },
        { family: 'Roboto', style: 'Light' },
      ];
      const result = service.resolveBatch(fonts, 'AR', 'مرحبا');
      expect(result.size).toBe(2);
      expect(result.get('Inter:SemiBold')?.family).toBe('Noto Sans Arabic');
      expect(result.get('Inter:SemiBold')?.style).toBe('SemiBold');
    });

    it('resolveBatch returns no mapping for EN target without english mapping', () => {
      const service = new FontService(defaultMapping);
      const fonts: FontName[] = [
        { family: 'Cairo', style: 'Regular' },
      ];
      const result = service.resolveBatch(fonts, 'EN', 'Hello');
      expect(result.size).toBe(0);
    });

    it('does not change font if already the target Arabic font', () => {
      const arMapping: FontMapping = {
        arabic: { family: 'Cairo', style: 'Regular' },
        english: null,
      };
      const service = new FontService(arMapping);
      const result = service.resolveFont(
        { family: 'Cairo', style: 'Regular' },
        'AR',
        'مرحبا',
      );
      expect(result.changed).toBe(false);
    });
  });
});

import type { TargetScript } from '../../shared/types/PluginTypes';
import {
  FONTS_WITH_ARABIC_SUPPORT,
} from '../../shared/types/FontTypes';
import type { FontName, FontMapping, FontResolution } from '../../shared/types/FontTypes';
import { textContainsArabic } from '../../shared/utils/text';

const DEFAULT_ARABIC_FONT: FontName = { family: 'Noto Sans Arabic', style: 'Regular' };

export class FontService {
  private mapping: FontMapping;

  constructor(mapping: FontMapping) {
    this.mapping = mapping;
  }

  setMapping(mapping: FontMapping): void {
    this.mapping = mapping;
  }

  getMapping(): FontMapping {
    return this.mapping;
  }

  hasGlyphSupport(text: string, fontName: FontName): boolean {
    if (!textContainsArabic(text)) {
      return true;
    }
    return FONTS_WITH_ARABIC_SUPPORT.has(fontName.family);
  }

  resolveBatch(
    fonts: FontName[],
    targetLang: TargetScript,
    text: string,
  ): Map<string, FontName> {
    const mapping = new Map<string, FontName>();
    for (const font of fonts) {
      const resolved = this.resolveFont(font, targetLang, text);
      if (resolved.changed) {
        mapping.set(`${font.family}:${font.style}`, resolved.font);
      }
    }
    return mapping;
  }

  resolveFont(
    currentFont: FontName,
    targetLang: TargetScript,
    text: string,
  ): FontResolution {
    if (targetLang === 'EN') {
      if (this.mapping.english) {
        const targetFont: FontName = {
          family: this.mapping.english.family,
          style: currentFont.style,
        };
        if (targetFont.family === currentFont.family) {
          return { font: currentFont, changed: false };
        }
        return { font: targetFont, changed: true };
      }
      return { font: currentFont, changed: false };
    }

    if (this.mapping.arabic) {
      const targetFont: FontName = {
        family: this.mapping.arabic.family,
        style: currentFont.style,
      };
      if (targetFont.family === currentFont.family) {
        return { font: currentFont, changed: false };
      }
      return { font: targetFont, changed: true };
    }

    if (this.hasGlyphSupport(text, currentFont)) {
      return { font: currentFont, changed: false };
    }

    return {
      font: { family: DEFAULT_ARABIC_FONT.family, style: currentFont.style },
      changed: true,
    };
  }
}

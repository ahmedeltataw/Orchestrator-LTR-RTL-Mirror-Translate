import { ARABIC_UNICODE_RANGES } from '../types/FontTypes';

export function textContainsArabic(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.codePointAt(i);
    if (code === undefined) continue;
    for (const [start, end] of ARABIC_UNICODE_RANGES) {
      if (code >= start && code <= end) return true;
    }
  }
  return false;
}

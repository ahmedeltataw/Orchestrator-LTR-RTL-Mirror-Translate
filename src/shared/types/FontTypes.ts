export interface FontName {
  family: string;
  style: string;
}

export interface FontMapping {
  arabic: FontName | null;
  english: FontName | null;
  arabicStyleId?: string | null;
  englishStyleId?: string | null;
}

export interface FontResolution {
  font: FontName;
  changed: boolean;
}

export const ARABIC_UNICODE_RANGES: readonly [number, number][] = [
  [0x0600, 0x06FF],
  [0x0750, 0x077F],
  [0x08A0, 0x08FF],
  [0xFB50, 0xFDFF],
  [0xFE70, 0xFEFF],
  [0x1EE00, 0x1EEFF],
];

export const FONTS_WITH_ARABIC_SUPPORT: ReadonlySet<string> = new Set([
  'Arial',
  'Arial Unicode MS',
  'Tahoma',
  'Noto Sans Arabic',
  'Noto Naskh Arabic',
  'Noto Kufi Arabic',
  'Cairo',
  'Tajawal',
  'Almarai',
  'IBM Plex Sans Arabic',
  'Amiri',
  'Droid Arabic Naskh',
  'Droid Arabic Kufi',
  'Scheherazade New',
  'Scheherazade',
  'Lateef',
  'Harmattan',
  'Rakkas',
  'Katibeh',
  'Lemonada',
  'Changa',
  'El Messiri',
  'Readex Pro',
  'Rubik',
  'Geeza Pro',
  'Geeza Pro Interface',
  'Baghdad',
  'Nadeem',
  'KufiStandardGK',
  'Damascus',
  'Damascus Light',
  'Damascus Medium',
  'Damascus Semibold',
  'Damascus Bold',
  'Muna',
  'Muna Black',
  'Al Bayan',
  'DecoType Naskh',
  'Diwan Kufi',
  'Diwan Thuluth',
  'Diwan Saksia',
  'Kawkab Mono',
  'Noto Sans',
  'Noto Serif',
  'Noto Sans Display',
  'Noto Serif Display',
]);

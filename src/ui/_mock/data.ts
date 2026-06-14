import type { Direction } from '../../shared/types/PluginTypes';
import type {
  SettingsResponse,
  AvailableFont,
  DirectionDetectedResponse,
  TransformResultMessage,
  TranslationProgressMessage,
  CommandProgressMessage,
} from '../../shared/types/Messages';

export const mockAvailableFonts: AvailableFont[] = [
  { family: 'Inter', style: 'Regular' },
  { family: 'Inter', style: 'Bold' },
  { family: 'Inter', style: 'Medium' },
  { family: 'Noto Sans Arabic', style: 'Regular' },
  { family: 'Noto Sans Arabic', style: 'Bold' },
  { family: 'Noto Naskh Arabic', style: 'Regular' },
  { family: 'Amiri', style: 'Regular' },
  { family: 'Cairo', style: 'Regular' },
  { family: 'Cairo', style: 'Bold' },
  { family: 'Vazirmatn', style: 'Regular' },
  { family: 'Roboto', style: 'Regular' },
  { family: 'Roboto', style: 'Medium' },
  { family: 'SF Pro Display', style: 'Regular' },
  { family: 'SF Pro Display', style: 'Bold' },
];

export const mockSettings: SettingsResponse = {
  type: 'settings',
  availableFonts: mockAvailableFonts,
  documentFonts: ['Inter', 'Noto Sans Arabic', 'Cairo', 'Roboto', 'Amiri'],
  fontMapping: {
    arabic: { family: 'Noto Sans Arabic', style: 'Regular' },
    english: { family: 'Inter', style: 'Regular' },
  },
  textStyles: [
    { id: '1', name: 'Heading/H1', fontName: { family: 'Inter', style: 'Bold' } },
    { id: '2', name: 'Heading/H2', fontName: { family: 'Inter', style: 'SemiBold' } },
    { id: '3', name: 'Body/Regular', fontName: { family: 'Inter', style: 'Regular' } },
    { id: '4', name: 'Arabic/Body', fontName: { family: 'Noto Sans Arabic', style: 'Regular' } },
    { id: '5', name: 'Arabic/Title', fontName: { family: 'Cairo', style: 'Bold' } },
  ],
  arabicStyleId: '4',
  englishStyleId: '3',
};

export const mockTranslateSuccess: TransformResultMessage = {
  type: 'transform-result',
  success: true,
  nodesTransformed: 12,
  pendingTranslations: 0,
};

export const mockTranslateWithPending: TransformResultMessage = {
  type: 'transform-result',
  success: true,
  nodesTransformed: 5,
  pendingTranslations: 8,
};

export const mockTranslateError: TransformResultMessage = {
  type: 'transform-result',
  success: false,
  nodesTransformed: 0,
  error: 'API rate limit exceeded. Please wait a moment and try again.',
};

export const mockTranslationProgress: TranslationProgressMessage = {
  type: 'translation-progress',
  current: 3,
  total: 12,
  message: 'Translating text node 3 of 12...',
};

export const mockCommandProgress: CommandProgressMessage = {
  type: 'command-progress',
  current: 2,
  total: 5,
  phase: 'Mirroring layout',
};

export const mockDirectionDetected: DirectionDetectedResponse = {
  type: 'direction-detected',
  direction: 'ltr-to-rtl' as Direction,
};

export const mockDirectionAuto: DirectionDetectedResponse = {
  type: 'direction-detected',
  direction: 'rtl-to-ltr' as Direction,
};

export const mockQualityIssues = {
  type: 'quality-issues',
  issues: [
    { type: 'missing-font', severity: 'error', message: 'Arabic font "Noto Sans Arabic" not found on 3 text nodes' },
    { type: 'layout-overlap', severity: 'warning', message: '2 elements may overlap after mirroring' },
    { type: 'untranslated', severity: 'warning', message: '1 text node still contains LTR content' },
    { type: 'missing-mirror', severity: 'info', message: 'Frame "Button/Secondary" has no auto-layout' },
  ],
  score: 72,
  totalChecked: 15,
} as const;

export const mockStates = {
  idle: {
    nodeCount: 0,
    hasSelection: false,
    loading: false,
    detecting: false,
    status: { text: '', type: 'idle' as const },
    translationProgress: null,
    commandProgress: null,
    showSettings: false,
    arabicFont: '',
    englishFont: '',
    availableFonts: [],
    settingsLoaded: true,
    quality: null,
  },
  ready: {
    nodeCount: 12,
    hasSelection: true,
    loading: false,
    detecting: false,
    status: { text: '', type: 'idle' as const },
    translationProgress: null,
    commandProgress: null,
    showSettings: false,
    arabicFont: 'Noto Sans Arabic (Regular)',
    englishFont: 'Inter (Regular)',
    availableFonts: mockAvailableFonts,
    settingsLoaded: true,
    quality: null,
  },
  translating: {
    nodeCount: 12,
    hasSelection: true,
    loading: true,
    detecting: false,
    status: { text: 'Translating...', type: 'processing' as const },
    translationProgress: { current: 5, total: 12, message: 'Translating text node 5 of 12...' },
    commandProgress: { current: 3, total: 5, phase: 'Mirroring layout' },
    showSettings: false,
    arabicFont: 'Noto Sans Arabic (Regular)',
    englishFont: 'Inter (Regular)',
    availableFonts: mockAvailableFonts,
    settingsLoaded: true,
    quality: null,
  },
  quality: {
    nodeCount: 12,
    hasSelection: true,
    loading: false,
    detecting: false,
    status: { text: 'Done! 12 properties transformed', type: 'done' as const },
    translationProgress: null,
    commandProgress: null,
    showSettings: false,
    arabicFont: 'Noto Sans Arabic (Regular)',
    englishFont: 'Inter (Regular)',
    availableFonts: mockAvailableFonts,
    settingsLoaded: true,
    quality: {
      issues: [
        { type: 'missing-font', severity: 'error', message: 'Arabic font "Noto Sans Arabic" not found on 3 text nodes' },
        { type: 'layout-overlap', severity: 'warning', message: '2 elements may overlap after mirroring' },
        { type: 'untranslated', severity: 'warning', message: '1 text node still contains LTR content' },
      ],
      score: 72,
      totalChecked: 15,
    },
  },
  settings: {
    nodeCount: 12,
    hasSelection: true,
    loading: false,
    detecting: false,
    status: { text: '', type: 'idle' as const },
    translationProgress: null,
    commandProgress: null,
    showSettings: true,
    arabicFont: 'Noto Sans Arabic (Regular)',
    englishFont: 'Inter (Regular)',
    availableFonts: mockAvailableFonts,
    settingsLoaded: true,
    quality: null,
  },
};
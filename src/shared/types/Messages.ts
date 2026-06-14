import type { Direction } from './PluginTypes';
import type { FontName, FontMapping } from './FontTypes';

export interface AvailableFont {
  family: string;
  style: string;
}

export interface TextStyleInfo {
  id: string;
  name: string;
  fontName: FontName;
}

export interface SelectionInfoMessage {
  type: 'selection-info';
  nodeCount: number;
  hasSelection: boolean;
  rtlDisabled: boolean;
  ltrDisabled: boolean;
}

export interface TransformResultMessage {
  type: 'transform-result';
  success: boolean;
  nodesTransformed: number;
  error?: string;
  pendingTranslations?: number;
  layoutMirrored?: boolean;
}

export interface QualityIssuesMessage {
  type: 'quality-issues';
  issues: { type: string; severity: string; message: string }[];
  score: number;
  totalChecked: number;
}

export interface CommandProgressMessage {
  type: 'command-progress';
  current: number;
  total: number;
  phase: string;
}

export interface TranslationProgressMessage {
  type: 'translation-progress';
  current: number;
  total: number;
  status?: string;
  message: string;
}

export interface SettingsResponse {
  type: 'settings';
  fontMapping: FontMapping;
  availableFonts: AvailableFont[];
  documentFonts: string[];
  textStyles?: TextStyleInfo[];
  arabicStyleId?: string | null;
  englishStyleId?: string | null;
  smartProtection?: boolean;
  enableFontMapping?: boolean;
  translateOnly?: boolean;
  targetLanguage?: string;
  mirrorParentComponents?: boolean;
  editOriginal?: boolean;
  variantComponents?: boolean;
  nvidiaApiKeyConfigured?: boolean;
}

export interface TranslateTextsMessage {
  type: 'translate-texts';
  texts: string[];
  translateId: number;
  source: string;
  target: string;
}

export interface DirectionDetectedResponse {
  type: 'direction-detected';
  direction: Direction;
}

export interface DirectionStateMessage {
  type: 'direction-state';
  rtlDisabled: boolean;
  ltrDisabled: boolean;
}

export interface SmartProtectionStateMessage {
  type: 'smart-protection-state';
  enabled: boolean;
}

export interface FontMappingStateMessage {
  type: 'font-mapping-state';
  enabled: boolean;
}

export interface TranslateOnlyStateMessage {
  type: 'translate-only-state';
  enabled: boolean;
}

export interface TargetLanguageStateMessage {
  type: 'target-language-state';
  language: string;
}

export interface EditOriginalStateMessage {
  type: 'edit-original-state';
  enabled: boolean;
}

export interface ToggleEditOriginalMessage {
  type: 'toggle-edit-original';
  enabled: boolean;
}

export interface FontLoadedMessage {
  type: 'font-loaded';
  family: string;
  success: boolean;
}

export interface FontListMessage {
  type: 'FONT_LIST';
  fonts: { family: string; style: string }[];
}

export interface CancelTransformMessage {
  type: 'cancel-transform';
}

export interface TransformMessage {
  type: 'transform';
  direction: Direction;
  translateOnly?: boolean;
  targetLanguage?: string;
  editOriginal?: boolean;
  variantComponents?: boolean;
}

export interface RateLimitExhaustedMessage {
  type: 'rate-limit-exhausted';
  waitMinutes: number;
  message: string;
}

export interface MirrorOnlyMessage {
  type: 'mirror-only';
  direction: Direction;
  editOriginal?: boolean;
  variantComponents?: boolean;
}

export interface MirrorParentComponentsMessage {
  type: 'mirror-parent-components';
  enabled: boolean;
}

export interface MirrorParentComponentsStateMessage {
  type: 'mirror-parent-components-state';
  enabled: boolean;
}

export interface ToggleVariantComponentsMessage {
  type: 'toggle-variant-components';
  enabled: boolean;
}

export interface VariantComponentsStateMessage {
  type: 'variant-components-state';
  enabled: boolean;
}

export interface SetNvidiaApiKeyMessage {
  type: 'set-nvidia-api-key';
  nvidiaApiKey: string;
}

export interface NvidiaApiKeyStateMessage {
  type: 'nvidia-api-key-state';
  configured: boolean;
}

export interface TranslationCacheResponse {
  type: 'translation-cache';
  entries: [string, string][];
}

export type UIMessage =
  | SelectionInfoMessage
  | TransformResultMessage
  | QualityIssuesMessage
  | CommandProgressMessage
  | TranslationProgressMessage
  | SettingsResponse
  | TranslateTextsMessage
  | DirectionDetectedResponse
  | DirectionStateMessage
  | SmartProtectionStateMessage
  | FontMappingStateMessage
  | TranslateOnlyStateMessage
  | TargetLanguageStateMessage
  | EditOriginalStateMessage
  | FontLoadedMessage
  | FontListMessage
  | CancelTransformMessage
  | TransformMessage
  | RateLimitExhaustedMessage
  | MirrorOnlyMessage
  | TranslationCacheResponse
  | MirrorParentComponentsMessage
  | MirrorParentComponentsStateMessage
  | ToggleVariantComponentsMessage
  | VariantComponentsStateMessage
  | SetNvidiaApiKeyMessage
  | NvidiaApiKeyStateMessage;

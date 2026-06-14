import type { FontName } from './FontTypes';

export type QualityIssueType = 'missing-glyphs' | 'auto-resize' | 'child-overlap' | 'child-out-of-bounds';
export type QualityIssueSeverity = 'warning' | 'error';

export interface QualityIssue {
  type: QualityIssueType;
  severity: QualityIssueSeverity;
  index: number;
  message: string;
}

export interface QualityReport {
  issues: QualityIssue[];
  score: number;
  hasIssues: boolean;
  totalChecked: number;
}

export interface ValidatedTextNode {
  text: string;
  font: FontName;
  autoResize: string;
}

export interface ValidatedChild {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ValidatedContainer {
  children: ValidatedChild[];
  width: number;
  height: number;
}

export interface ValidationConfig {
  textNodes: ValidatedTextNode[];
  containers: ValidatedContainer[];
}

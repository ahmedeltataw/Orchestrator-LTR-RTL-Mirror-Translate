export type Direction = 'rtl-to-ltr' | 'ltr-to-rtl';

export type TextDirection = 'RTL' | 'LTR';

export type TextAlignmentHorizontal =
  | 'LEFT'
  | 'RIGHT'
  | 'CENTER'
  | 'JUSTIFIED';

export type TargetScript = 'AR' | 'EN';

export type AxisAlignment = 'MIN' | 'MAX' | 'CENTER' | 'SPACE_BETWEEN';

export type ConstraintType = 'MIN' | 'MAX' | 'STRETCH' | 'CENTER' | 'SCALE';

export type LayoutMode = 'NONE' | 'HORIZONTAL' | 'VERTICAL';

export interface NodeGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PaddingGeometry {
  paddingLeft: number;
  paddingRight: number;
  paddingTop: number;
  paddingBottom: number;
}

export interface AutoLayoutProperties {
  layoutMode: LayoutMode;
  primaryAxisAlignItems: AxisAlignment;
  paddingLeft: number;
  paddingRight: number;
  paddingTop: number;
  paddingBottom: number;
  itemSpacing: number;
  layoutWrap?: LayoutWrapMode;
}

export type CounterAxisAlignment = 'MIN' | 'MAX' | 'CENTER' | 'BASELINE';

export type LayoutWrapMode = 'NO_WRAP' | 'WRAP';

export type AxisSizingMode = 'FIXED' | 'AUTO';

export interface AutoLayoutNode {
  layoutMode: LayoutMode;
  primaryAxisAlignItems: AxisAlignment;
  counterAxisAlignItems: CounterAxisAlignment;
  paddingLeft: number;
  paddingRight: number;
  paddingTop: number;
  paddingBottom: number;
  itemSpacing: number;
  layoutWrap: LayoutWrapMode;
  primaryAxisSizingMode: AxisSizingMode;
  counterAxisSizingMode: AxisSizingMode;
}

export interface ConstraintPair {
  horizontal: ConstraintType;
  vertical: ConstraintType;
}

export interface MirrorResult<T> {
  original: T;
  mirrored: T;
  changed: boolean;
}

export interface TransformResult {
  success: boolean;
  nodesTransformed: number;
  error?: string;
}

export type TextAutoResize = 'NONE' | 'WIDTH_AND_HEIGHT' | 'HEIGHT' | 'TRUNCATE';

export type OperationMode = 'translate-and-mirror' | 'mirror-only' | 'translate-only';

export interface TextNode {
  textAlignHorizontal: TextAlignmentHorizontal;
  textAutoResize: TextAutoResize;
}

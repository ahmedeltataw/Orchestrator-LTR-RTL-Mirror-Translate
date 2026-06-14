export type FigNodeType =
  | 'TEXT'
  | 'FRAME'
  | 'GROUP'
  | 'COMPONENT'
  | 'COMPONENT_SET'
  | 'INSTANCE'
  | 'VECTOR'
  | 'LINE'
  | 'ELLIPSE'
  | 'RECTANGLE'
  | 'POLYGON'
  | 'STAR'
  | 'BOOLEAN_OPERATION'
  | 'SECTION';

export interface FigNode {
  readonly type: string;
  readonly children?: readonly FigNode[];
  readonly layoutMode?: string;
  readonly primaryAxisAlignItems?: string;
  readonly counterAxisAlignItems?: string;
  readonly paddingLeft?: number;
  readonly paddingRight?: number;
  readonly paddingTop?: number;
  readonly paddingBottom?: number;
  readonly primaryAxisSizingMode?: string;
  readonly counterAxisSizingMode?: string;
  readonly itemSpacing?: number;
  readonly x?: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly overriddenProperties?: readonly string[];
}

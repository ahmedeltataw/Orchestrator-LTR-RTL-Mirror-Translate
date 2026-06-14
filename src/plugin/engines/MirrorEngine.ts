import type {
  Direction,
  AxisAlignment,
  ConstraintType,
  LayoutMode,
  NodeGeometry,
  AutoLayoutProperties,
} from '../../shared/types/PluginTypes';

export class MirrorEngine {
  private direction: Direction;

  constructor(direction: Direction) {
    this.direction = direction;
  }

  getDirection(): Direction {
    return this.direction;
  }

  mirrorPosition(x: number, width: number, parentWidth: number): number {
    return parentWidth - x - width;
  }

  mirrorChildrenPositions(
    children: readonly NodeGeometry[],
    containerWidth: number,
  ): NodeGeometry[] {
    return children.map((child) => ({
      ...child,
      x: this.mirrorPosition(child.x, child.width, containerWidth),
    }));
  }

  flipAlignment(alignment: AxisAlignment): AxisAlignment {
    if (alignment === 'MIN') return 'MAX';
    if (alignment === 'MAX') return 'MIN';
    return alignment;
  }

  mirrorAutoLayout(layout: AutoLayoutProperties): AutoLayoutProperties {
    if (layout.layoutMode === 'NONE') return layout;

    const shouldFlipPrimary =
      layout.layoutMode === 'HORIZONTAL' &&
      layout.primaryAxisAlignItems !== 'CENTER' &&
      layout.primaryAxisAlignItems !== 'SPACE_BETWEEN';

    return {
      ...layout,
      primaryAxisAlignItems: shouldFlipPrimary
        ? this.flipAlignment(layout.primaryAxisAlignItems)
        : layout.primaryAxisAlignItems,
      paddingLeft: layout.paddingRight,
      paddingRight: layout.paddingLeft,
    };
  }

  shouldReverseChildren(layoutMode: LayoutMode): boolean {
    return layoutMode === 'HORIZONTAL';
  }

  flipConstraint(constraint: ConstraintType): ConstraintType {
    if (constraint === 'MIN') return 'MAX';
    if (constraint === 'MAX') return 'MIN';
    return constraint;
  }
}

/**
 * NodeClassifier — Type guards and classifiers for Figma SceneNodes.
 *
 * Centralizes node type checking to eliminate duplicated inline checks
 * across the plugin codebase.
 */

/** Checks if a node is a TextNode. */
export function isTextNode(node: SceneNode): node is TextNode {
  return node.type === 'TEXT';
}

/** Checks if a node is a FrameNode. */
export function isFrameNode(node: SceneNode): node is FrameNode {
  return node.type === 'FRAME';
}

/** Checks if a node is a FrameNode with an active auto-layout (not NONE). */
export function isAutoLayoutFrame(node: SceneNode): node is FrameNode {
  if (node.type !== 'FRAME') return false;
  const layoutMode = (node as FrameNode).layoutMode;
  return layoutMode !== undefined && layoutMode !== 'NONE';
}

/** Checks if a node is a GroupNode. */
export function isGroupNode(node: SceneNode): node is GroupNode {
  return node.type === 'GROUP';
}

/** Checks if a node is a ComponentNode. */
export function isComponentNode(node: SceneNode): node is ComponentNode {
  return node.type === 'COMPONENT';
}

/** Checks if a node is an InstanceNode. */
export function isInstanceNode(node: SceneNode): node is InstanceNode {
  return node.type === 'INSTANCE';
}

/** Checks if a node is a ComponentSetNode. */
export function isComponentSetNode(node: SceneNode): node is ComponentSetNode {
  return node.type === 'COMPONENT_SET';
}

/** Checks if a node is a SectionNode. */
export function isSectionNode(node: SceneNode): node is SectionNode {
  return node.type === 'SECTION';
}

/** Checks if a node is a BooleanOperationNode. */
export function isBooleanOperationNode(node: SceneNode): node is BooleanOperationNode {
  return node.type === 'BOOLEAN_OPERATION';
}

/** Checks if a node is a ComponentNode or InstanceNode. */
export function isComponentOrInstance(node: SceneNode): boolean {
  return node.type === 'COMPONENT' || node.type === 'INSTANCE';
}

/** Checks if a node has a non-empty children array. */
export function hasChildren(node: SceneNode): node is SceneNode & { children: readonly SceneNode[] } {
  return 'children' in node && (node.children as SceneNode[]).length > 0;
}

/** Checks if a node is a container type (frame, group, component, instance, component-set, section). */
export function isContainerNode(node: SceneNode): boolean {
  return (
    isFrameNode(node) ||
    isGroupNode(node) ||
    isComponentNode(node) ||
    isInstanceNode(node) ||
    isComponentSetNode(node) ||
    isSectionNode(node)
  );
}

/** Checks if a node is a vector-like shape (vector, line, ellipse, rectangle, polygon, star, boolean-op). */
export function isVectorLike(node: SceneNode): boolean {
  switch (node.type) {
    case 'VECTOR':
    case 'LINE':
    case 'ELLIPSE':
    case 'RECTANGLE':
    case 'POLYGON':
    case 'STAR':
    case 'BOOLEAN_OPERATION':
      return true;
    default:
      return false;
  }
}

/** Checks if a node is a type the plugin can process (text, container, or vector-like). */
export function isSupportedNode(node: SceneNode): boolean {
  return isTextNode(node) || isContainerNode(node) || isVectorLike(node);
}

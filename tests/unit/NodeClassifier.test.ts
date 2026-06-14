import {
  isTextNode,
  isFrameNode,
  isAutoLayoutFrame,
  isGroupNode,
  isComponentNode,
  isInstanceNode,
  isComponentSetNode,
  isSectionNode,
  isBooleanOperationNode,
  isComponentOrInstance,
  hasChildren,
  isContainerNode,
  isVectorLike,
  isSupportedNode,
} from '../../src/plugin/traversal/NodeClassifier';

// Cast plain objects as SceneNode for testing (Figma types are global from @figma/plugin-typings)
const mkNode = (obj: Record<string, unknown>) => obj as unknown as SceneNode;

describe('NodeClassifier', () => {
  describe('isTextNode', () => {
    it('identifies TEXT nodes', () => {
      expect(isTextNode(mkNode({ type: 'TEXT' }))).toBe(true);
    });

    it('rejects non-TEXT nodes', () => {
      expect(isTextNode(mkNode({ type: 'FRAME' }))).toBe(false);
    });
  });

  describe('isFrameNode', () => {
    it('identifies FRAME nodes', () => {
      expect(isFrameNode(mkNode({ type: 'FRAME' }))).toBe(true);
    });

    it('rejects non-FRAME nodes', () => {
      expect(isFrameNode(mkNode({ type: 'GROUP' }))).toBe(false);
    });
  });

  describe('isAutoLayoutFrame', () => {
    it('identifies HORIZONTAL auto layout frames', () => {
      expect(isAutoLayoutFrame(mkNode({ type: 'FRAME', layoutMode: 'HORIZONTAL' }))).toBe(true);
    });

    it('identifies VERTICAL auto layout frames', () => {
      expect(isAutoLayoutFrame(mkNode({ type: 'FRAME', layoutMode: 'VERTICAL' }))).toBe(true);
    });

    it('rejects frames with NONE layout', () => {
      expect(isAutoLayoutFrame(mkNode({ type: 'FRAME', layoutMode: 'NONE' }))).toBe(false);
    });

    it('rejects frames without layoutMode', () => {
      expect(isAutoLayoutFrame(mkNode({ type: 'FRAME' }))).toBe(false);
    });

    it('rejects non-FRAME nodes', () => {
      expect(isAutoLayoutFrame(mkNode({ type: 'GROUP', layoutMode: 'HORIZONTAL' }))).toBe(false);
    });
  });

  describe('isGroupNode', () => {
    it('identifies GROUP nodes', () => {
      expect(isGroupNode(mkNode({ type: 'GROUP' }))).toBe(true);
    });

    it('rejects non-GROUP nodes', () => {
      expect(isGroupNode(mkNode({ type: 'FRAME' }))).toBe(false);
    });
  });

  describe('isComponentNode', () => {
    it('identifies COMPONENT nodes', () => {
      expect(isComponentNode(mkNode({ type: 'COMPONENT' }))).toBe(true);
    });

    it('rejects non-COMPONENT nodes', () => {
      expect(isComponentNode(mkNode({ type: 'INSTANCE' }))).toBe(false);
    });
  });

  describe('isInstanceNode', () => {
    it('identifies INSTANCE nodes', () => {
      expect(isInstanceNode(mkNode({ type: 'INSTANCE' }))).toBe(true);
    });

    it('rejects non-INSTANCE nodes', () => {
      expect(isInstanceNode(mkNode({ type: 'COMPONENT' }))).toBe(false);
    });
  });

  describe('isComponentSetNode', () => {
    it('identifies COMPONENT_SET nodes', () => {
      expect(isComponentSetNode(mkNode({ type: 'COMPONENT_SET' }))).toBe(true);
    });

    it('rejects non-COMPONENT_SET nodes', () => {
      expect(isComponentSetNode(mkNode({ type: 'FRAME' }))).toBe(false);
    });
  });

  describe('isSectionNode', () => {
    it('identifies SECTION nodes', () => {
      expect(isSectionNode(mkNode({ type: 'SECTION' }))).toBe(true);
    });

    it('rejects non-SECTION nodes', () => {
      expect(isSectionNode(mkNode({ type: 'FRAME' }))).toBe(false);
    });
  });

  describe('isBooleanOperationNode', () => {
    it('identifies BOOLEAN_OPERATION nodes', () => {
      expect(isBooleanOperationNode(mkNode({ type: 'BOOLEAN_OPERATION' }))).toBe(true);
    });

    it('rejects non-BOOLEAN_OPERATION nodes', () => {
      expect(isBooleanOperationNode(mkNode({ type: 'FRAME' }))).toBe(false);
    });
  });

  describe('isComponentOrInstance', () => {
    it('identifies COMPONENT', () => {
      expect(isComponentOrInstance(mkNode({ type: 'COMPONENT' }))).toBe(true);
    });

    it('identifies INSTANCE', () => {
      expect(isComponentOrInstance(mkNode({ type: 'INSTANCE' }))).toBe(true);
    });

    it('rejects other types', () => {
      expect(isComponentOrInstance(mkNode({ type: 'FRAME' }))).toBe(false);
    });
  });

  describe('hasChildren', () => {
    it('returns true when children array is non-empty', () => {
      expect(hasChildren(mkNode({ type: 'FRAME', children: [{ type: 'TEXT' }] }))).toBe(true);
    });

    it('returns false when children array is empty', () => {
      expect(hasChildren(mkNode({ type: 'FRAME', children: [] }))).toBe(false);
    });

    it('returns false when no children property', () => {
      expect(hasChildren(mkNode({ type: 'TEXT' }))).toBe(false);
    });
  });

  describe('isContainerNode', () => {
    it('identifies FRAME as container', () => {
      expect(isContainerNode(mkNode({ type: 'FRAME' }))).toBe(true);
    });

    it('identifies GROUP as container', () => {
      expect(isContainerNode(mkNode({ type: 'GROUP' }))).toBe(true);
    });

    it('identifies COMPONENT as container', () => {
      expect(isContainerNode(mkNode({ type: 'COMPONENT' }))).toBe(true);
    });

    it('identifies INSTANCE as container', () => {
      expect(isContainerNode(mkNode({ type: 'INSTANCE' }))).toBe(true);
    });

    it('identifies COMPONENT_SET as container', () => {
      expect(isContainerNode(mkNode({ type: 'COMPONENT_SET' }))).toBe(true);
    });

    it('identifies SECTION as container', () => {
      expect(isContainerNode(mkNode({ type: 'SECTION' }))).toBe(true);
    });

    it('rejects TEXT as container', () => {
      expect(isContainerNode(mkNode({ type: 'TEXT' }))).toBe(false);
    });
  });

  describe('isVectorLike', () => {
    it('identifies VECTOR', () => {
      expect(isVectorLike(mkNode({ type: 'VECTOR' }))).toBe(true);
    });

    it('identifies LINE', () => {
      expect(isVectorLike(mkNode({ type: 'LINE' }))).toBe(true);
    });

    it('identifies ELLIPSE', () => {
      expect(isVectorLike(mkNode({ type: 'ELLIPSE' }))).toBe(true);
    });

    it('rejects FRAME', () => {
      expect(isVectorLike(mkNode({ type: 'FRAME' }))).toBe(false);
    });
  });

  describe('isSupportedNode', () => {
    it('supports TEXT', () => {
      expect(isSupportedNode(mkNode({ type: 'TEXT' }))).toBe(true);
    });

    it('supports FRAME', () => {
      expect(isSupportedNode(mkNode({ type: 'FRAME' }))).toBe(true);
    });

    it('supports VECTOR', () => {
      expect(isSupportedNode(mkNode({ type: 'VECTOR' }))).toBe(true);
    });

    it('rejects unknown types', () => {
      expect(isSupportedNode(mkNode({ type: 'SLICE' }))).toBe(false);
    });
  });
});

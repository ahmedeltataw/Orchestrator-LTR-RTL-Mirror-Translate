import { walkSceneNodesAsync } from './sceneTraversal';
import { isNodeValid } from './nodeUtils';
import { yieldToUI } from './yieldToUI';
import {
  isTextNode,
  isFrameNode,
  isGroupNode,
  isInstanceNode,
  isSectionNode,
  isAutoLayoutFrame,
  isBooleanOperationNode,
  isVectorLike,
  hasChildren,
} from '../traversal/NodeClassifier';

export type AxisAlignment = 'MIN' | 'MAX' | 'CENTER' | 'SPACE_BETWEEN';

export function flipAxisAlignment(a: AxisAlignment): AxisAlignment {
  if (a === 'MIN') return 'MAX';
  if (a === 'MAX') return 'MIN';
  return a;
}

export function flipConstraint(c: string): string {
  if (c === 'MIN') return 'MAX';
  if (c === 'MAX') return 'MIN';
  return c;
}

export function mirrorEffects(node: SceneNode): void {
  if (!isNodeValid(node)) return;
  if (!('effects' in node)) return;
  const fx = node.effects;
  if (!fx || fx.length === 0) return;
  node.effects = fx.map((effect) => {
    if ((effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') && effect.offset) {
      return { ...effect, offset: { x: -effect.offset.x, y: effect.offset.y } };
    }
    return effect;
  }) as typeof fx;
}

const textContentCache = new Map<string, boolean>();

export function resetTextContentCache(): void {
  textContentCache.clear();
}

export async function hasTextContent(node: SceneNode): Promise<boolean> {
  const cacheKey = node.id;
  if (textContentCache.has(cacheKey)) return textContentCache.get(cacheKey)!;
  const stack: SceneNode[] = [node];
  let count = 0;
  while (stack.length > 0) {
    const n = stack.shift()!;
    if (isTextNode(n)) {
      textContentCache.set(cacheKey, true);
      return true;
    }
    if (hasChildren(n)) {
      stack.unshift(...(n.children as SceneNode[]));
    }
    count++;
    if (count % 20 === 0) await yieldToUI();
  }
  textContentCache.set(cacheKey, false);
  return false;
}

export function isIconNode(node: SceneNode): boolean {
  if (isVectorLike(node)) return true;
  if ((isFrameNode(node) || isGroupNode(node) || isBooleanOperationNode(node)) &&
      node.width <= 64 && node.height <= 64) {
    if (!hasChildren(node)) return false;
    return (node.children as SceneNode[]).every(c => isVectorLike(c));
  }
  return false;
}

function mirrorImageFills(node: SceneNode): void {
  if (!('fills' in node)) return;
  const fills = (node as GeometryMixin).fills;
  if (!fills || !Array.isArray(fills) || fills.length === 0) return;
  const hasImageFill = fills.some(f => f.type === 'IMAGE');
  if (!hasImageFill) return;
  (node as GeometryMixin).fills = fills.map(fill => {
    if (fill.type !== 'IMAGE' || !fill.scaleTransform) return fill;
    const t = fill.scaleTransform;
    return {
      ...fill,
      scaleTransform: [
        [-t[0][0], t[0][1], t[0][0] + t[0][2]],
        [-t[1][0], t[1][1], t[1][0] + t[1][2]],
      ],
    } as Paint;
  }) as typeof fills;
}

type LayoutDirection = 'LTR' | 'RTL';

function isPrimarilyHorizontal(frame: FrameNode): boolean {
  if (frame.layoutMode === 'NONE' && frame.children.length > 1) {
    const kids = frame.children as SceneNode[];
    const xSpread = Math.max(...kids.map(k => k.x)) - Math.min(...kids.map(k => k.x));
    const ySpread = Math.max(...kids.map(k => k.y)) - Math.min(...kids.map(k => k.y));
    return xSpread > ySpread;
  }
  return false;
}

export async function refreshLayout(frame: FrameNode): Promise<void> {
  const queue: FrameNode[] = [frame];
  let count = 0;
  while (queue.length > 0) {
    const f = queue.shift()!;
    const currentMode = f.layoutMode;
    if (currentMode !== 'NONE') {
      const savedProps = {
        primaryAxisAlignItems: f.primaryAxisAlignItems,
        counterAxisAlignItems: f.counterAxisAlignItems,
        itemSpacing: f.itemSpacing,
        primaryAxisSizingMode: f.primaryAxisSizingMode,
        counterAxisSizingMode: f.counterAxisSizingMode,
        clipsContent: 'clipsContent' in f ? f.clipsContent : null,
        overflowDirection: (f as any).overflowDirection ?? null,
        layoutWrap: (f as any).layoutWrap ?? null,
      };

      f.layoutMode = 'NONE';
      f.layoutMode = currentMode;
      f.primaryAxisSizingMode = savedProps.primaryAxisSizingMode;
      f.counterAxisSizingMode = savedProps.counterAxisSizingMode;
      f.primaryAxisAlignItems = savedProps.primaryAxisAlignItems;
      f.counterAxisAlignItems = savedProps.counterAxisAlignItems;
      f.itemSpacing = savedProps.itemSpacing;
      if (savedProps.clipsContent !== null) {
        f.clipsContent = savedProps.clipsContent;
      }
      if (savedProps.overflowDirection !== null) {
        try { (f as any).overflowDirection = savedProps.overflowDirection; } catch {
          console.warn('[mirrorAutoLayoutFrame] overflowDirection restore failed');
        }
        try { (f as any).layoutWrap = savedProps.layoutWrap; } catch {
          console.warn('[mirrorAutoLayoutFrame] layoutWrap restore failed');
        }
      }
    }

    for (const child of f.children) {
      if (isAutoLayoutFrame(child)) {
        queue.push(child as FrameNode);
      }
    }

    count++;
    if (count % 5 === 0) await yieldToUI();
  }
}

function flipDirectionValue(value: string): string | null {
  const map: Record<string, string> = {
    'Left': 'Right', 'Right': 'Left',
    'LTR': 'RTL', 'RTL': 'LTR',
    'Start': 'End', 'End': 'Start',
    'left': 'right', 'right': 'left',
    'ltr': 'rtl', 'rtl': 'ltr',
    'start': 'end', 'end': 'start',
  };
  return map[value] ?? null;
}

const DIR_PROP_KEYWORDS = ['direction', 'layout', 'side', 'align', 'position'];

export function trySwapInstanceVariant(instance: InstanceNode): boolean {
  const mainComp = instance.mainComponent;
  if (!mainComp) return false;
  const parentSet = mainComp.parent;
  if (!parentSet || parentSet.type !== 'COMPONENT_SET') return false;
  const defs = (parentSet as ComponentSetNode).componentPropertyDefinitions;
  if (!defs) return false;
  const props = instance.componentProperties;
  if (!props) return false;

  for (const propName of Object.keys(defs)) {
    const def = defs[propName];
    if (def.type !== 'VARIANT') continue;
    const propNameLower = propName.toLowerCase();
    const isDirectionProp = DIR_PROP_KEYWORDS.some(kw => propNameLower.includes(kw));
    if (!isDirectionProp) continue;
    const currentProp = props[propName];
    if (!currentProp || typeof currentProp.value !== 'string') continue;
    const opposite = flipDirectionValue(currentProp.value);
    if (!opposite) continue;
    if (def.variantOptions && def.variantOptions.includes(opposite)) {
      instance.setProperties({ [propName]: opposite });
      return true;
    }
  }
  return false;
}

async function deepProcessInstances(frame: FrameNode, direction: LayoutDirection, skipDetach?: boolean): Promise<void> {
  const queue: SceneNode[] = [...frame.children];
  let processedCount = 0;
  while (queue.length > 0) {
    const node = queue.shift()!;
    if (!isNodeValid(node)) continue;

    processedCount++;
    if (processedCount % 10 === 0) await yieldToUI();
    if (node.name.includes('[no-flip]')) continue;
    if (isIconNode(node)) continue;

    if (isInstanceNode(node)) {
      const instance = node as InstanceNode;
      if (skipDetach) continue;
      let detached: FrameNode;
      try {
        detached = instance.detachInstance();
      } catch (e) {
        console.warn('[deepProcessInstances] detachInstance failed:', e);
        continue;
      }
      if (!isNodeValid(detached)) continue;
      if (isAutoLayoutFrame(detached)) {
        await mirrorAutoLayoutFrame(detached, direction);
      } else {
        await applyDirection(detached, direction);
      }
      if ('children' in detached) {
        queue.push(...(detached.children as SceneNode[]));
      }
      continue;
    }

    if ('children' in node && !isIconNode(node)) {
      queue.push(...(node.children as SceneNode[]));
    }
  }
}

export async function applyDirection(node: SceneNode, direction: LayoutDirection, skipDetach?: boolean): Promise<FrameNode> {
  if (node.name.includes('[no-flip]')) return node as unknown as FrameNode;
  if (!isNodeValid(node)) return node as unknown as FrameNode;

  if (isIconNode(node)) return node as unknown as FrameNode;
  if (!(await hasTextContent(node))) return node as unknown as FrameNode;

  if (isInstanceNode(node)) {
    const instance = node as InstanceNode;
    if (skipDetach) {
      // Variant Components mode — the instance was already placed on the correct
      // variant by createVariantFromInstance. Don't try to swap it back.
      return instance as unknown as FrameNode;
    }
    let frame: FrameNode;
    try {
      frame = instance.detachInstance();
    } catch (e) {
      console.warn('[applyDirection] detachInstance failed:', e);
      return instance as unknown as FrameNode;
    }
    return await applyDirection(frame, direction);
  }

  if (isGroupNode(node) && 'children' in node) {
    for (const child of [...node.children]) {
      if (isNodeValid(child) && !isIconNode(child)) {
        await applyDirection(child, direction);
      }
    }
    return node as unknown as FrameNode;
  }

  if (isSectionNode(node) && 'children' in node) {
    const sectChildren = [...(node as unknown as FrameNode).children];
    for (let i = sectChildren.length - 1; i >= 0; i--) {
      try { (node as unknown as FrameNode).appendChild(sectChildren[i]); } catch {
        console.warn('[applyDirection] appendChild (section) failed');
      }
    }
    for (const child of [...(node as unknown as FrameNode).children]) {
      if (isNodeValid(child) && !isIconNode(child) &&
          (isInstanceNode(child) || isAutoLayoutFrame(child))) {
        await applyDirection(child, direction);
      }
    }
    return node as unknown as FrameNode;
  }

  const frame = node as FrameNode;

  const isAutoLayout = 'layoutMode' in frame && frame.layoutMode !== 'NONE';

  if (isAutoLayout) {
    await mirrorAutoLayoutFrame(frame, direction);
    await deepProcessInstances(frame, direction, skipDetach);
    return frame;
  }

  const containerWidth = frame.width;

  if (isPrimarilyHorizontal(frame)) {
    const children = [...frame.children];
    try {
      for (let i = children.length - 1; i >= 0; i--) {
        frame.appendChild(children[i]);
      }
    } catch (e) {
      console.warn('[applyDirection] reverse children failed:', e);
    }
  }
  for (const child of [...(frame.children as SceneNode[])]) {
    if (!isNodeValid(child)) continue;

    if (isIconNode(child)) {
      child.x = containerWidth - child.x - child.width;
      continue;
    }

    child.x = containerWidth - child.x - child.width;
    if ('constraints' in child && !isInstanceNode(child)) {
      const c = (child as FrameNode).constraints;
      (child as FrameNode).constraints = {
        horizontal: flipConstraint(c.horizontal) as 'MIN' | 'MAX' | 'STRETCH' | 'CENTER' | 'SCALE',
        vertical: c.vertical,
      };
    }
    mirrorEffects(child);
    mirrorImageFills(child);
  }

  for (const child of [...frame.children]) {
    if (!isNodeValid(child)) continue;
    if (isIconNode(child)) continue;
    if (!(await hasTextContent(child))) continue;
    if (isInstanceNode(child) || isAutoLayoutFrame(child)) {
      await applyDirection(child, direction, skipDetach);
    }
  }

  await deepProcessInstances(frame, direction, skipDetach);

  return frame;
}

async function mirrorAutoLayoutFrame(frame: FrameNode, direction: LayoutDirection): Promise<void> {
  const origPrimaryAlign = frame.primaryAxisAlignItems;
  const origCounterAlign = frame.counterAxisAlignItems;

  if (frame.layoutMode === 'HORIZONTAL') {
    if (origPrimaryAlign !== 'CENTER' && origPrimaryAlign !== 'SPACE_BETWEEN') {
      frame.primaryAxisAlignItems = flipAxisAlignment(origPrimaryAlign);
    }
  }

  if (frame.layoutMode === 'VERTICAL') {
    if (origCounterAlign === 'MIN' || origCounterAlign === 'MAX') {
      frame.counterAxisAlignItems = flipAxisAlignment(origCounterAlign) as 'MIN' | 'MAX';
    }
  }

  const pl = frame.paddingLeft;
  if (pl !== frame.paddingRight) {
    frame.paddingLeft = frame.paddingRight;
    frame.paddingRight = pl;
  }

  if (frame.layoutMode === 'HORIZONTAL') {
    const children = [...frame.children];
    for (let i = children.length - 1; i >= 0; i--) {
      try { frame.appendChild(children[i]); } catch {
        console.warn('[applyDirection] appendChild (reverse) failed');
      }
    }
  }

  for (const child of frame.children) {
    if (isIconNode(child)) continue;

    if ('layoutPositioning' in child && (child as any).layoutPositioning === 'ABSOLUTE') {
      child.x = frame.width - child.x - child.width;
      if ('constraints' in child && !isInstanceNode(child)) {
        const c = (child as FrameNode).constraints;
        (child as FrameNode).constraints = {
          horizontal: flipConstraint(c.horizontal) as 'MIN' | 'MAX' | 'STRETCH' | 'CENTER' | 'SCALE',
          vertical: c.vertical,
        };
      }
      mirrorEffects(child);
      mirrorImageFills(child);
      continue;
    }

    if (!(await hasTextContent(child))) continue;

    if ('constraints' in child && !isInstanceNode(child)) {
      const c = (child as FrameNode).constraints;
      (child as FrameNode).constraints = {
        horizontal: flipConstraint(c.horizontal) as 'MIN' | 'MAX' | 'STRETCH' | 'CENTER' | 'SCALE',
        vertical: c.vertical,
      };
    }
    mirrorEffects(child);
    mirrorImageFills(child);
  }

  const textAlign = direction === 'RTL' ? 'RIGHT' as const : 'LEFT' as const;
  await walkSceneNodesAsync([frame], (node) => {
    if (isTextNode(node)) {
      const tn = node;
      if (tn.textAlignHorizontal === 'CENTER' || tn.textAlignHorizontal === 'JUSTIFIED') return;
      tn.textAlignHorizontal = textAlign;
      if (direction === 'RTL' && Number(tn.paragraphIndent) > 0) {
        tn.paragraphIndent = 0;
      }
    }
  });

  for (const child of [...frame.children]) {
    if (!isNodeValid(child)) continue;
    if (isIconNode(child)) continue;
    if (!(await hasTextContent(child))) continue;
    if (isInstanceNode(child)) {
      const instance = child as InstanceNode;
      if (trySwapInstanceVariant(instance)) continue;
      let detached: FrameNode;
      try {
        detached = instance.detachInstance();
      } catch {
        continue;
      }
      if (isAutoLayoutFrame(detached)) {
        await mirrorAutoLayoutFrame(detached, direction);
      } else {
        await applyDirection(detached, direction);
      }
      continue;
    }
    if (isAutoLayoutFrame(child)) {
      await mirrorAutoLayoutFrame(child as FrameNode, direction);
    }
  }

  await refreshLayout(frame);
}

export async function mirrorParentComponents(node: SceneNode): Promise<{ success: boolean; parent?: ComponentNode; error?: string }> {
  if (node.type !== 'INSTANCE') {
    return { success: false, error: 'Node is not an instance' };
  }
  const mainComponent = (node as InstanceNode).mainComponent;
  if (!mainComponent) {
    return { success: false, error: 'No main component found' };
  }
  return { success: true, parent: mainComponent };
}

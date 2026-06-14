import { yieldToUI } from './yieldToUI';
import { applyDirection } from './layoutMirror';
import { walkSceneNodesAsync } from './sceneTraversal';
import { isTextNode } from '../traversal/NodeClassifier';
import { TranslationApiService } from '../services/TranslationApiService';
import { FontService } from '../services/FontService';
import type { TargetScript } from '../../shared/types/PluginTypes';

const DIRECTION_PROP_NAME = 'Direction';

export type VariantDirection = 'RTL' | 'LTR';

type DirectionPropertyDefinitions = {
  [propertyName: string]: {
    type: string;
    defaultValue: string | boolean;
    variantOptions?: string[];
  };
};

function targetVariantName(direction: VariantDirection): string {
  return `${DIRECTION_PROP_NAME}=${direction}`;
}

function findVariantByName(
  componentSet: ComponentSetNode,
  name: string,
): ComponentNode | undefined {
  return componentSet.children.find(
    (child) => child.type === 'COMPONENT' && child.name === name,
  ) as ComponentNode | undefined;
}

function hasDirectionProperty(defs: DirectionPropertyDefinitions | undefined): boolean {
  if (!defs) return false;
  return Object.keys(defs).some((key) => key.startsWith(DIRECTION_PROP_NAME + ' '));
}

function ensureDirectionProperty(componentSet: ComponentSetNode): boolean {
  const defs = componentSet.componentPropertyDefinitions as unknown as DirectionPropertyDefinitions;
  if (hasDirectionProperty(defs)) return true;
  try {
    componentSet.addComponentProperty(DIRECTION_PROP_NAME, 'VARIANT', 'Default');
    return true;
  } catch (e) {
    return false;
  }
}

function tryCreateInstanceFromVariant(
  componentSet: ComponentSetNode,
  name: string,
): InstanceNode | null {
  const variant = findVariantByName(componentSet, name);
  if (!variant) return null;
  try {
    return variant.createInstance();
  } catch (e) {
    return null;
  }
}

async function translateTextNodes(
  node: SceneNode,
  direction: VariantDirection,
): Promise<void> {
  const texts: string[] = [];
  const textNodes: TextNode[] = [];
  await walkSceneNodesAsync([node], (n) => {
    if (isTextNode(n)) {
      texts.push(n.characters);
      textNodes.push(n as TextNode);
    }
  }, 100);
  if (texts.length === 0) return;

  const source = direction === 'RTL' ? 'English' : 'Arabic';
  const target = direction === 'RTL' ? 'Arabic' : 'English';

  const translateApi = new TranslationApiService();
  const result = await translateApi.translate(texts, source, target);
  if (!result.translations || result.translations.length === 0) return;

  // Collect fonts needed
  const fontEntries: string[] = [];
  const fontService = new FontService({ arabic: null, english: null });
  const targetLang: TargetScript = direction === 'RTL' ? 'AR' : 'EN';

  for (let i = 0; i < textNodes.length; i++) {
    const tn = textNodes[i];
    const translation = result.translations[i];
    if (translation === null || translation === tn.characters) continue;
    try {
      const currentFont = tn.fontName;
      if (currentFont !== figma.mixed) {
        const resolution = fontService.resolveFont(currentFont, targetLang, translation);
        const font = resolution.changed ? resolution.font : currentFont;
        fontEntries.push(`${font.family}:${font.style}`);
      }
    } catch {
      // skip font resolution for this node
    }
  }

  // Load all fonts
  const loaded = new Set<string>();
  for (const entry of fontEntries) {
    if (loaded.has(entry)) continue;
    loaded.add(entry);
    const [family, style] = entry.split(':');
    try {
      await figma.loadFontAsync({ family, style });
    } catch {
      try {
        await figma.loadFontAsync({ family, style: 'Regular' });
      } catch {
        // continue with original font
      }
    }
  }

  // Apply translations
  for (let i = 0; i < textNodes.length; i++) {
    const tn = textNodes[i];
    const translation = result.translations[i];
    if (translation === null || translation === tn.characters) continue;
    try {
      const originalAutoResize = tn.textAutoResize;
      tn.textAutoResize = 'WIDTH_AND_HEIGHT';
      tn.characters = translation;
      tn.textAutoResize = originalAutoResize;
      const currentFont = tn.fontName;
      if (currentFont !== figma.mixed) {
        const resolution = fontService.resolveFont(currentFont, targetLang, translation);
        if (resolution.changed) {
          try {
            tn.fontName = resolution.font;
          } catch {
            // keep original font
          }
        }
      }
    } catch (e) {
      console.warn('[variantComponents] setText failed:', e);
    }
  }
}

async function appendDirectionVariant(
  componentSet: ComponentSetNode,
  sourceVariant: ComponentNode,
  direction: VariantDirection,
): Promise<InstanceNode | null> {
  if (!ensureDirectionProperty(componentSet)) return null;

  const newVariant = sourceVariant.clone() as ComponentNode;
  if (!newVariant) return null;
  newVariant.name = targetVariantName(direction);

  try {
    componentSet.appendChild(newVariant);
  } catch (e) {
    try { newVariant.remove(); } catch {
      console.warn('[variantComponents] rollback remove failed');
    }
    return null;
  }

  // Mirror the new variant's layout + translate its text
  try {
    await applyDirection(newVariant, direction);
    await translateTextNodes(newVariant, direction);
  } catch {
    // Mirror/translate failed — proceed anyway
  }

  await yieldToUI();

  try {
    return newVariant.createInstance();
  } catch (e) {
    return null;
  }
}

async function buildNewComponentSet(
  mainComp: ComponentNode,
  direction: VariantDirection,
): Promise<InstanceNode | null> {
  const originalDirection: VariantDirection = direction === 'RTL' ? 'LTR' : 'RTL';
  const parent = mainComp.parent;
  const originalName = mainComp.name;

  try {
    // 1. Rename the original mainComp as the first variant
    mainComp.name = targetVariantName(originalDirection);

    // 2. Clone it for the new direction variant
    const newVariant = mainComp.clone() as ComponentNode;
    if (!newVariant) {
      mainComp.name = originalName;
      return null;
    }
    newVariant.name = targetVariantName(direction);

    // 3. Combine into a ComponentSet — the ORIGINAL mainComp itself moves into the set
    //    figma.combineAsVariants positions the result at mainComp's original index
    const targetParent = (parent && (parent.type === 'FRAME' || parent.type === 'PAGE'))
      ? (parent as unknown as FrameNode | PageNode)
      : figma.currentPage;

    const componentSet = figma.combineAsVariants(
      [mainComp, newVariant],
      targetParent,
    );
    componentSet.name = originalName;

    // 4. Ensure Direction property is set up (figma.combineAsVariants may auto-create it)
    try {
      componentSet.addComponentProperty(DIRECTION_PROP_NAME, 'VARIANT', originalDirection);
    } catch {
      // already exists — fine
    }

    // 5. Mirror the new variant's layout + translate its text
    try {
      const targetVariant = findVariantByName(componentSet, targetVariantName(direction));
      if (targetVariant) {
        await applyDirection(targetVariant, direction);
        await translateTextNodes(targetVariant, direction);
      }
    } catch (e) {
      // Mirror/translate failed — variant still exists
    }

    await yieldToUI();

    // 6. Create and return an instance of the new direction variant
    return tryCreateInstanceFromVariant(componentSet, targetVariantName(direction));

  } catch (e) {
    // Restore mainComp name if it wasn't consumed by a ComponentSet
    if (!mainComp.parent || mainComp.parent.type !== 'COMPONENT_SET') {
      mainComp.name = originalName;
    }
    return null;
  }
}

export async function createVariantFromInstance(
  instance: InstanceNode,
  direction: VariantDirection,
): Promise<InstanceNode | null> {
  try {
    const mainComp = instance.mainComponent;
    if (!mainComp) return null;
    if (mainComp.remote) return null;

    if (mainComp.parent && mainComp.parent.type === 'COMPONENT_SET') {
      const componentSet = mainComp.parent as ComponentSetNode;
      const existing = tryCreateInstanceFromVariant(componentSet, targetVariantName(direction));
      if (existing) return existing;
      return await appendDirectionVariant(componentSet, mainComp, direction);
    }

    return await buildNewComponentSet(mainComp, direction);
  } catch (e) {
    return null;
  }
}

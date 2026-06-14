import { FontService } from './services/FontService';
import type { FontMapping, FontName } from '../shared/types/FontTypes';
import type { TargetScript } from '../shared/types/PluginTypes';

import { CommandManager } from './commands/CommandManager';
import { walkSceneNodesAsync } from './utils/sceneTraversal';
import { textContainsArabic } from '../shared/utils/text';
import { TranslationApiService, AllProvidersExhaustedError } from './services/TranslationApiService';
import { applyDirection, refreshLayout, resetTextContentCache } from './utils/layoutMirror';
import { createVariantFromInstance } from './utils/variantComponents';
import { isNodeValid } from './utils/nodeUtils';
import { yieldToUI, yieldAfterBatch } from './utils/yieldToUI';
import {
  isTextNode,
  isComponentOrInstance,
  isAutoLayoutFrame,
  hasChildren,
} from './traversal/NodeClassifier';
const fontService = new FontService({ arabic: null, english: null });

const translateApi = new TranslationApiService();

async function loadCacheLazy(): Promise<void> {
  try {
    const saved = await figma.clientStorage.getAsync('translationCache');
    if (saved && Array.isArray(saved)) {
      translateApi.loadCacheEntries(saved);
    }
  } catch {
    console.warn('[main] failed to load translationCache from clientStorage');
  }
}

figma.clientStorage.getAsync('fontMapping').then((saved) => {
  if (saved) fontService.setMapping(saved as FontMapping);
}).catch(() => {
  console.warn('[main] failed to load fontMapping');
});

let smartProtection = true;
figma.clientStorage.getAsync('smartProtection').then((val) => {
  if (typeof val === 'boolean') smartProtection = val;
}).catch(() => {
  console.warn('[main] failed to load smartProtection');
});

let enableFontMapping = true;
figma.clientStorage.getAsync('enableFontMapping').then((val) => {
  if (typeof val === 'boolean') enableFontMapping = val;
}).catch(() => {
  console.warn('[main] failed to load enableFontMapping');
});

let translateOnly = false;
figma.clientStorage.getAsync('translateOnly').then((val) => {
  if (typeof val === 'boolean') translateOnly = val;
}).catch(() => {
  console.warn('[main] failed to load translateOnly');
});

let editOriginal = false;
figma.clientStorage.getAsync('editOriginal').then((val) => {
  if (typeof val === 'boolean') editOriginal = val;
}).catch(() => {
  console.warn('[main] failed to load editOriginal');
});

let targetLanguage = '';
figma.clientStorage.getAsync('targetLanguage').then((val) => {
  if (typeof val === 'string') targetLanguage = val;
}).catch(() => {
  console.warn('[main] failed to load targetLanguage');
});

let mirrorParentComponents = false;
figma.clientStorage.getAsync('mirrorParentComponents').then((val) => {
  if (typeof val === 'boolean') mirrorParentComponents = val;
}).catch(() => {
  console.warn('[main] failed to load mirrorParentComponents');
});

let variantComponents = false;
figma.clientStorage.getAsync('variantComponents').then((val) => {
  if (typeof val === 'boolean') variantComponents = val;
}).catch(() => {
  console.warn('[main] failed to load variantComponents');
});

let nvidiaApiKey = '';
figma.clientStorage.getAsync('nvidiaApiKey').then((val) => {
  if (typeof val === 'string' && val.startsWith('nvapi-')) {
    nvidiaApiKey = val;
    translateApi.setNvidiaApiKey(val);
  }
}).catch(() => {
  console.warn('[main] failed to load nvidiaApiKey from clientStorage');
});

async function collectTextContentsAsync(nodes: SceneNode[]): Promise<string[]> {
  const texts: string[] = [];
  await walkSceneNodesAsync(nodes, (node) => {
    if (isTextNode(node)) {
      texts.push(node.characters);
    }
  }, 100);
  return texts;
}

async function collectAllFontsAsync(nodes: SceneNode[]): Promise<FontName[]> {
  const fontSet = new Map<string, FontName>();
  await walkSceneNodesAsync(nodes, (node) => {
    if (isTextNode(node)) {
      try {
        const f = (node as TextNode).fontName;
        if (f !== figma.mixed) {
          const key = `${f.family}:${f.style}`;
          if (!fontSet.has(key)) {
            fontSet.set(key, { family: f.family, style: f.style });
          }
        }
      } catch {
        console.warn('[collectAllFontsAsync] fontName access failed');
      }
    }
  }, 30);
  return [...fontSet.values()];
}

async function getUsedFonts(): Promise<{ family: string; style: string }[]> {
  const fontSet = new Map<string, { family: string; style: string }>();

  const addFont = (family: string, style: string) => {
    const key = `${family}:${style}`;
    if (!fontSet.has(key)) {
      fontSet.set(key, { family, style });
    }
  };

  for (const textStyle of figma.getLocalTextStyles()) {
    addFont(textStyle.fontName.family, textStyle.fontName.style);
  }

  const nodes = figma.currentPage.children;
  const stack = [...nodes];
  let count = 0;
  while (stack.length > 0) {
    const node = stack.shift()!;
    if (isTextNode(node)) {
      const textNode = node;
      const fontName = textNode.fontName;
      if (fontName !== figma.mixed) {
        addFont(fontName.family, fontName.style);
      } else {
        const allFonts = textNode.getRangeAllFontNames(0, textNode.characters.length);
        for (const font of allFonts) {
          addFont(font.family, font.style);
        }
      }
    }
    if (hasChildren(node)) {
      stack.unshift(...[...(node.children as SceneNode[])]);
    }
    count++;
    if (count % 20 === 0) await yieldToUI();
  }
  return [...fontSet.values()];
}

async function loadFontWithFallback(family: string, style: string): Promise<string> {
  try {
    await figma.loadFontAsync({ family, style });
    return style;
  } catch {
    try {
      await figma.loadFontAsync({ family, style: 'Regular' });
      return 'Regular';
    } catch {
      return 'Regular';
    }
  }
}

async function detectCurrentDirection(node: SceneNode): Promise<'rtl' | 'ltr' | null> {
  if (isAutoLayoutFrame(node)) {
    const frame = node as FrameNode;
    if (frame.layoutMode === 'HORIZONTAL') {
      if (frame.primaryAxisAlignItems === 'MAX') return 'rtl';
      if (frame.primaryAxisAlignItems === 'MIN') return 'ltr';
    }
  }

  let rtlCount = 0;
  let ltrCount = 0;
  let count = 0;
  const stack = [node];
  while (stack.length > 0) {
    const n = stack.shift()!;
    if (isTextNode(n)) {
      const align = n.textAlignHorizontal;
      if (align === 'RIGHT') rtlCount++;
      if (align === 'LEFT') ltrCount++;
    }
    if (hasChildren(n)) {
      stack.unshift(...[...(n.children as SceneNode[])]);
    }
    count++;
    if (count % 20 === 0) await yieldToUI();
  }
  if (rtlCount > ltrCount) return 'rtl';
  if (ltrCount > rtlCount) return 'ltr';

  if ('children' in node && 'layoutMode' in node && (node as FrameNode).layoutMode === 'HORIZONTAL') {
    const children = [...(node.children as SceneNode[])].filter((c) => isNodeValid(c));
    if (children.length >= 2) {
      const first = children[0];
      const last = children[children.length - 1];
      if ('x' in first && 'x' in last) {
        if (first.x > last.x) return 'rtl';
        if (first.x < last.x) return 'ltr';
      }
    }
  }
  return null;
}

figma.showUI("__UI_HTML__", { width: 380, height: 640 });

let cancelRequested = false;

figma.ui.onmessage = async (msg) => {

  if (msg.type === 'cancel-transform') {
    cancelRequested = true;
    return;
  }

  if (msg.type === 'transform') {
    const useTranslateOnly = msg.translateOnly ?? translateOnly;
    const useEditOriginal = msg.editOriginal ?? editOriginal;
    const useTargetLanguage = msg.targetLanguage ?? targetLanguage;
    const useVariantComponents = msg.variantComponents ?? variantComponents;

    const sel = [...figma.currentPage.selection];
    if (smartProtection && sel.length > 0) {
      const currentDir = await detectCurrentDirection(sel[0]);
      const targetIsRTL = msg.direction === 'ltr-to-rtl';
      if ((targetIsRTL && currentDir === 'rtl') || (!targetIsRTL && currentDir === 'ltr')) {
        figma.ui.postMessage({ type: 'transform-result', success: true, nodesTransformed: 0 });
        return;
      }
    }
    try {
      let selection: SceneNode[];

      const shouldSkipClone = useTranslateOnly || useEditOriginal;

      if (shouldSkipClone) {
        selection = sel.filter(isNodeValid);
      } else {
        // Clone the selection first, then work on the clones
        const clones: SceneNode[] = [];
        let hasComponents = false;
        for (const node of sel) {
          if (!isNodeValid(node)) continue;
          const parent = node.parent;
          if (!parent || !('children' in parent)) continue;
          const siblings = [...(parent.children as SceneNode[])];
          const idx = siblings.indexOf(node);
          if (idx === -1) continue;

          let clone: SceneNode;
          try {
            clone = node.clone();
          } catch (e) {
            console.warn('[clone] failed:', e);
            continue;
          }
          if (!isNodeValid(clone)) continue;

          try {
            parent.insertChild(idx + 1, clone);
          } catch (e) {
            console.warn('[clone] insertChild failed:', e);
            continue;
          }

          const targetNode = clone as SceneNode;
          if (isComponentOrInstance(node)) {
            hasComponents = true;
          }

          if (targetNode && isNodeValid(targetNode) && targetNode.parent) {
            if (useVariantComponents && !useEditOriginal && targetNode.type === 'INSTANCE') {
              const dir: 'RTL' | 'LTR' = msg.direction === 'ltr-to-rtl' ? 'RTL' : 'LTR';
              const variantInstance = await createVariantFromInstance(
                targetNode as InstanceNode,
                dir,
              );
              if (variantInstance) {
                try {
                  const parentRef = targetNode.parent;
                  const indexRef = ('children' in parentRef)
                    ? (parentRef.children as SceneNode[]).indexOf(targetNode as any)
                    : -1;
                  if (indexRef >= 0) {
                    parentRef.insertChild(indexRef, variantInstance);
                    (targetNode as SceneNode).remove();
                    clones.push(variantInstance);
                    continue;
                  }
                } catch (e) {
                  console.warn('[variantComponents] replace failed:', e);
                }
              }
            }
            clones.push(targetNode);
          }
        }
        if (clones.length > 0) {
          figma.currentPage.selection = clones;
        }
        if (hasComponents) {
          figma.notify('تم إنشاء نسخة مستقلة وعكس اتجاهاتها للحفاظ على سلامة الـ Component الأصلي');
        }
        selection = clones;
      }

      await yieldToUI();

      const layoutDir: 'LTR' | 'RTL' = msg.direction === 'ltr-to-rtl' ? 'RTL' : 'LTR';

      const originalSizes = new Map<SceneNode, { w: number; h: number }>();
      const originalClipsContent = new Map<SceneNode, boolean>();
      const originalOverflowDirection = new Map<SceneNode, string>();
      const originalLayoutPositioning = new Map<SceneNode, string>();

      async function saveSizesAsync(nodes: SceneNode[]): Promise<void> {
        await walkSceneNodesAsync(nodes, (n) => {
          originalSizes.set(n, { w: n.width, h: n.height });
          if ('clipsContent' in n) {
            originalClipsContent.set(n, (n as FrameNode).clipsContent);
          }
          if ('overflowDirection' in n) {
            originalOverflowDirection.set(n, (n as any).overflowDirection);
          }
          if ('layoutPositioning' in n) {
            originalLayoutPositioning.set(n, (n as any).layoutPositioning);
          }
        }, 30);
      }
      await saveSizesAsync(selection);

      await yieldToUI();

      const allFontsInSelection = await collectAllFontsAsync(selection);
      const bulkFontMap = enableFontMapping
        ? fontService.resolveBatch(allFontsInSelection, msg.direction === 'ltr-to-rtl' ? 'AR' : 'EN', '')
        : new Map<string, FontName>();
      const fontSet = new Set<string>();
      for (const font of allFontsInSelection) {
        const key = `${font.family}:${font.style}`;
        const mapped = bulkFontMap.get(key);
        if (mapped) {
          fontSet.add(`${mapped.family}:${mapped.style}`);
        } else {
          fontSet.add(key);
        }
      }
      if (fontSet.size > 0) {
        const fontEntries = [...fontSet];
        for (let i = 0; i < fontEntries.length; i++) {
          const [family, style] = fontEntries[i].split(':');
          await figma.loadFontAsync({ family, style }).catch(() => {});
          if ((i + 1) % 5 === 0) await yieldToUI();
        }
      }

      if (!useTranslateOnly) {
        resetTextContentCache();
        for (let i = 0; i < selection.length; i++) {
          const node = selection[i];
          if (!isNodeValid(node)) continue;

          figma.ui.postMessage({
            type: 'command-progress',
            phase: `Mirroring frame ${i + 1} of ${selection.length}...`,
            current: i + 1,
            total: selection.length,
          });

          if (cancelRequested) {
            cancelRequested = false;
            figma.commitUndo();
            figma.ui.postMessage({ type: 'transform-result', success: false, nodesTransformed: i });
            return;
          }

          try {
            const result = await applyDirection(node, layoutDir, useVariantComponents);
            selection[i] = result;
            if (node.type !== 'INSTANCE' && isAutoLayoutFrame(result)) {
              await refreshLayout(result);
            }
          } catch (e) {
            console.warn('[mirror] applyDirection failed:', e);
          }

          await yieldToUI();
        }

        await yieldAfterBatch([...originalSizes.entries()], 20, ([n, dims]) => {
          if (!isNodeValid(n)) return;
          if (isAutoLayoutFrame(n)) return;
          try { (n as unknown as FrameNode).resize(dims.w, dims.h); } catch {
            console.warn('[mirror] resize failed for', n.id);
          }
        });
        await yieldAfterBatch([...originalClipsContent.entries()], 20, ([n, clips]) => {
          if (!isNodeValid(n)) return;
          try { (n as unknown as FrameNode).clipsContent = clips; } catch {
            console.warn('[mirror] clipsContent restore failed for', n.id);
          }
        });
        await yieldAfterBatch([...originalOverflowDirection.entries()], 20, ([n, overflow]) => {
          if (!isNodeValid(n)) return;
          try { (n as any).overflowDirection = overflow; } catch {
            console.warn('[mirror] overflowDirection restore failed for', n.id);
          }
        });
        await yieldAfterBatch([...originalLayoutPositioning.entries()], 20, ([n, pos]) => {
          if (!isNodeValid(n)) return;
          try { (n as any).layoutPositioning = pos; } catch {
            console.warn('[mirror] layoutPositioning restore failed for', n.id);
          }
        });
      }

      const textContents = await collectTextContentsAsync(selection);

      if (textContents.length === 0) {
        figma.commitUndo();
        figma.ui.postMessage({
          type: 'transform-result',
          success: true,
          nodesTransformed: selection.length,
        });
        return;
      }

      if (cancelRequested) {
        cancelRequested = false;
        figma.commitUndo();
        figma.ui.postMessage({ type: 'transform-result', success: false, nodesTransformed: 0 });
        return;
      }

      await yieldToUI();

      figma.ui.postMessage({
        type: 'translation-progress',
        status: 'translating',
        current: 0,
        total: textContents.length,
        message: 'Translating Nodes...',
      });

      const source = msg.direction === 'ltr-to-rtl' ? 'English' : 'Arabic';
      const target = useTargetLanguage || (msg.direction === 'ltr-to-rtl' ? 'Arabic' : 'English');

      await loadCacheLazy();

      let progressCount = 0;
      const translationResult = await translateApi.translate(textContents, source, target, (current, total) => {
        progressCount++;
        if (progressCount % 5 !== 0) return;
        figma.ui.postMessage({
          type: 'translation-progress',
          status: 'translating',
          current,
          total,
          message: 'Translating Nodes...',
        });
      });
      if (translateApi) {
        figma.clientStorage.setAsync('translationCache', translateApi.getCacheEntries()).catch(() => {
          console.warn('[main] failed to save translationCache');
        });
      }

      if (cancelRequested) {
        cancelRequested = false;
        figma.commitUndo();
        figma.ui.postMessage({ type: 'transform-result', success: false, nodesTransformed: 0 });
        return;
      }

      const translationMap = new Map<string, string>();
      const pendingSet = new Set<string>();
      for (let i = 0; i < textContents.length; i++) {
        if (translationResult.translations[i] !== null) {
          translationMap.set(textContents[i], translationResult.translations[i]!);
        } else {
          pendingSet.add(textContents[i]);
        }
      }

      const targetLang: TargetScript = msg.direction === 'ltr-to-rtl' ? 'AR' : 'EN';

      interface TextJob {
        textNode: TextNode;
        newText: string;
        wasMixedFont: boolean;
        targetFont?: FontName;
      }
      const uniqueFonts = new Map<string, FontName>();
      const textJobs: TextJob[] = [];

      await walkSceneNodesAsync(selection, (node) => {
        if (!isNodeValid(node)) return;
        if (isTextNode(node)) {
          const textNode = node;
          let originalText: string;
          try {
            originalText = textNode.characters;
          } catch {
            return;
          }
          const newText = translationMap.get(originalText);
          if (newText !== undefined) {
            let currentFont: FontName | typeof figma.mixed;
            try {
              currentFont = textNode.fontName;
            } catch {
              return;
            }
            const wasMixedFont = currentFont === figma.mixed;
            const textJob: TextJob = { textNode, newText, wasMixedFont };
            if (enableFontMapping) {
              if (currentFont !== figma.mixed) {
                try {
                  const resolution = fontService.resolveFont(currentFont, targetLang, newText);
                  const font = resolution.changed ? resolution.font : currentFont;
                  if (resolution.changed) {
                    textJob.targetFont = font;
                  }
                  const key = `${font.family}:${font.style}`;
                  if (!uniqueFonts.has(key)) {
                    uniqueFonts.set(key, font);
                  }
                } catch (e) {
                  console.warn('[collectFontJobs] resolveFont failed:', e);
                }
              } else {
                try {
                  const allFonts = textNode.getRangeAllFontNames(0, textNode.characters.length);
                  for (const font of allFonts) {
                    const key = `${font.family}:${font.style}`;
                    if (!uniqueFonts.has(key)) {
                      uniqueFonts.set(key, font);
                    }
                  }
                } catch (e) {
                  console.warn('[collectFontJobs] getRangeAllFontNames failed:', e);
                }
              }
            }
            textJobs.push(textJob);
          }
        }
      }, 20);

      if (cancelRequested) {
        cancelRequested = false;
        figma.commitUndo();
        figma.ui.postMessage({ type: 'transform-result', success: false, nodesTransformed: 0 });
        return;
      }

      await yieldToUI();

      const fontEntries = [...uniqueFonts.entries()];
      if (fontEntries.length > 0) {
        figma.ui.postMessage({
          type: 'command-progress',
          phase: 'Loading fonts...',
          current: 0,
          total: fontEntries.length,
        });
        const BATCH_SIZE = 5;
        let loaded = 0;
        for (let i = 0; i < fontEntries.length; i += BATCH_SIZE) {
          const batch = fontEntries.slice(i, i + BATCH_SIZE);
          await Promise.all(batch.map(([_, font]) => loadFontWithFallback(font.family, font.style)));
          loaded += Math.min(BATCH_SIZE, fontEntries.length - i);
          figma.ui.postMessage({
            type: 'command-progress',
            phase: 'Loading fonts...',
            current: loaded,
            total: fontEntries.length,
          });
          await yieldToUI();
        }
      }

      const cmdManager = new CommandManager();
      for (const job of textJobs) {
        cmdManager.add({
          name: 'apply-text',
          execute: async () => {
            const originalAutoResize = job.textNode.textAutoResize;
            job.textNode.textAutoResize = 'WIDTH_AND_HEIGHT';
            job.textNode.characters = job.newText;
            job.textNode.textAutoResize = originalAutoResize;
            if (job.targetFont) {
              try {
                job.textNode.fontName = job.targetFont;
              } catch (e) {
                console.warn('[font] failed to apply font:', job.targetFont, e);
              }
            }
            if (job.wasMixedFont) {
              const posFont = job.textNode.getRangeFontName(0, 1);
              if (posFont !== figma.mixed) {
                const resolution = fontService.resolveFont(posFont as FontName, targetLang, job.newText);
                if (resolution.changed) {
                  job.textNode.setRangeFontName(0, job.newText.length, resolution.font);
                }
              }
            }
          },
        });
      }
      if (cancelRequested) {
        cancelRequested = false;
        figma.commitUndo();
        figma.ui.postMessage({ type: 'transform-result', success: false, nodesTransformed: 0 });
        return;
      }

      await cmdManager.executeAll(async (current, total) => {
        figma.ui.postMessage({
          type: 'command-progress',
          phase: 'Applying translations...',
          current,
          total,
        });
        if (current % 10 === 0) await yieldToUI();
      });

      await walkSceneNodesAsync(selection, (node) => {
        if (!isNodeValid(node)) return;
        if (isTextNode(node)) {
          const textNode = node;
          if (pendingSet.has(textNode.characters)) {
            const flag = '\u26A0\uFE0F ';
            if (!textNode.name.startsWith(flag)) {
              textNode.name = `${flag}${textNode.name}`;
            }
          }
        }
      }, 50);

      figma.commitUndo();
      figma.ui.postMessage({
        type: 'transform-result',
        success: true,
        nodesTransformed: textContents.length,
        pendingTranslations: pendingSet.size,
        layoutMirrored: useTranslateOnly ? false : translationResult.needsMirroring,
      });
    } catch (err) {
      if (err instanceof AllProvidersExhaustedError) {
        const mins = Math.ceil(err.waitMs / 60_000);
        figma.ui.postMessage({
          type: 'rate-limit-exhausted',
          waitMinutes: mins,
          message: `⏳ API tokens exhausted. Retry in ~${mins} minute(s).`,
        });
        figma.ui.postMessage({ type: 'transform-result', success: false, nodesTransformed: 0 });
        return;
      }
      console.warn('[transform] error:', err);
      figma.notify(`⚠️ خطأ في التحويل: ${String(err)}`);
      figma.ui.postMessage({
        type: 'transform-result',
        success: false,
        nodesTransformed: 0,
        error: String(err),
      });
    }
  }

  if (msg.type === 'detect-direction') {
    const selection = [...figma.currentPage.selection];
    let hasArabic = false;
    const stack = [...selection];
    let count = 0;
    while (stack.length > 0) {
      const node = stack.shift()!;
      if (isTextNode(node)) {
        if (textContainsArabic(node.characters)) {
          hasArabic = true;
          break;
        }
      }
      if ('children' in node) {
        stack.unshift(...[...(node.children as SceneNode[])]);
      }
      count++;
      if (count % 5 === 0) await yieldToUI();
    }
    const direction = hasArabic ? 'rtl-to-ltr' : 'ltr-to-rtl';
    figma.ui.postMessage({
      type: 'direction-detected',
      direction,
    });
  }

  if (msg.type === 'mirror-only') {
    const sel = [...figma.currentPage.selection];
    if (sel.length === 0) {
      figma.ui.postMessage({ type: 'transform-result', success: false, nodesTransformed: 0, error: 'No selection' });
      return;
    }
    const useVariantComponentsMo = msg.variantComponents ?? variantComponents;
    try {
      const layoutDir: 'LTR' | 'RTL' = msg.direction === 'ltr-to-rtl' ? 'RTL' : 'LTR';
      const clones: SceneNode[] = [];
      for (const node of sel) {
        if (!isNodeValid(node)) continue;
        const parent = node.parent;
        if (!parent || !('children' in parent)) continue;
        const siblings = [...(parent.children as SceneNode[])];
        const idx = siblings.indexOf(node);
        if (idx === -1) continue;
        let clone: SceneNode;
        try { clone = node.clone(); } catch { continue; }
        if (!isNodeValid(clone)) continue;
        try { parent.insertChild(idx + 1, clone); } catch { continue; }
        clones.push(clone);
      }
      if (clones.length > 0) figma.currentPage.selection = clones;

      const fontSet = new Set<string>();
      await walkSceneNodesAsync(clones, (node) => {
        if (node.type === 'TEXT') {
          try {
            const f = (node as TextNode).fontName;
            if (f !== figma.mixed) fontSet.add(`${f.family}:${f.style}`);
          } catch {
            console.warn('[load-fonts-mirror] fontName access failed');
          }
        }
      }, 30);
      if (fontSet.size > 0) {
        await Promise.all([...fontSet].map(k => {
          const [family, style] = k.split(':');
          return figma.loadFontAsync({ family, style }).catch(() => {
            console.warn('[load-fonts-mirror] font not found:', family, style);
          });
        }));
      }

      resetTextContentCache();
      for (let i = 0; i < clones.length; i++) {
        const node = clones[i];
        if (!isNodeValid(node)) continue;

        if (cancelRequested) {
          cancelRequested = false;
          figma.commitUndo();
          figma.ui.postMessage({ type: 'transform-result', success: false, nodesTransformed: i });
          return;
        }

        try {
          const result = await applyDirection(node, layoutDir, useVariantComponentsMo);
          clones[i] = result;
          if (node.type !== 'INSTANCE' && isAutoLayoutFrame(result)) await refreshLayout(result);
        } catch (e) {
          console.warn('[mirror-only] applyDirection failed:', e);
        }

        await yieldToUI();
      }

      figma.commitUndo();
      figma.ui.postMessage({
        type: 'transform-result',
        success: true,
        nodesTransformed: clones.length,
      });
    } catch (err) {
      figma.ui.postMessage({
        type: 'transform-result',
        success: false,
        nodesTransformed: 0,
        error: String(err),
      });
    }
  }

  if (msg.type === 'get-settings') {
    try {
      const availableFonts = await getUsedFonts();
      const mapping = fontService.getMapping();
      try {
        const allFonts = await figma.listAvailableFontsAsync();
        figma.ui.postMessage({ type: 'FONT_LIST', fonts: allFonts });
      } catch {
        console.warn('[main] listAvailableFontsAsync failed');
      }
      figma.ui.postMessage({
        type: 'settings',
        fontMapping: {
          arabic: mapping.arabic,
          english: mapping.english,
          arabicStyleId: mapping.arabicStyleId,
          englishStyleId: mapping.englishStyleId,
        },
        availableFonts,
        documentFonts: [...new Set(availableFonts.map(f => f.family))].sort(),
        textStyles: figma.getLocalTextStyles().map((s) => ({
          id: s.id,
          name: s.name,
          fontName: s.fontName,
        })),
        smartProtection,
        enableFontMapping,
        translateOnly,
        targetLanguage,
        mirrorParentComponents,
        editOriginal,
        variantComponents,
        nvidiaApiKeyConfigured: nvidiaApiKey.startsWith('nvapi-'),
      });
    } catch (error) {
    }
  }

  if (msg.type === 'toggle-smart-protection') {
    smartProtection = msg.enabled;
    await figma.clientStorage.setAsync('smartProtection', smartProtection);
  }

  if (msg.type === 'toggle-font-mapping') {
    enableFontMapping = msg.enabled;
    await figma.clientStorage.setAsync('enableFontMapping', enableFontMapping);
  }

  if (msg.type === 'toggle-translate-only') {
    translateOnly = msg.enabled;
    await figma.clientStorage.setAsync('translateOnly', translateOnly);
    figma.ui.postMessage({ type: 'translate-only-state', enabled: translateOnly });
  }

  if (msg.type === 'set-target-language') {
    targetLanguage = msg.language;
    await figma.clientStorage.setAsync('targetLanguage', targetLanguage);
    figma.ui.postMessage({ type: 'target-language-state', language: targetLanguage });
  }

  if (msg.type === 'toggle-mirror-parent-components') {
    mirrorParentComponents = msg.enabled;
    await figma.clientStorage.setAsync('mirrorParentComponents', mirrorParentComponents);
    figma.ui.postMessage({ type: 'mirror-parent-components-state', enabled: mirrorParentComponents });
  }

  if (msg.type === 'toggle-edit-original') {
    editOriginal = msg.enabled;
    await figma.clientStorage.setAsync('editOriginal', editOriginal);
  }

  if (msg.type === 'toggle-variant-components') {
    variantComponents = msg.enabled;
    await figma.clientStorage.setAsync('variantComponents', variantComponents);
    figma.ui.postMessage({ type: 'variant-components-state', enabled: variantComponents });
  }

  if (msg.type === 'set-nvidia-api-key') {
    const key = msg.nvidiaApiKey;
    nvidiaApiKey = key;
    translateApi.setNvidiaApiKey(key);
    await figma.clientStorage.setAsync('nvidiaApiKey', key);
    figma.ui.postMessage({ type: 'nvidia-api-key-state', configured: translateApi.hasNvidiaApiKey() });
  }

  if (msg.type === 'load-font') {
    try {
      await figma.loadFontAsync({ family: msg.family, style: 'Regular' });
      figma.ui.postMessage({ type: 'font-loaded', family: msg.family, success: true });
    } catch {
      figma.ui.postMessage({ type: 'font-loaded', family: msg.family, success: false });
    }
  }

  if (msg.type === 'save-settings') {
    const mapping: FontMapping = {
      arabic: msg.fontMapping.arabic,
      english: msg.fontMapping.english,
      arabicStyleId: msg.fontMapping.arabicStyleId,
      englishStyleId: msg.fontMapping.englishStyleId,
    };
    if (mapping.arabic) {
      try { await figma.loadFontAsync(mapping.arabic); } catch {
        console.warn('[font-mapping] failed to load arabic font');
      }
    }
    if (mapping.english) {
      try { await figma.loadFontAsync(mapping.english); } catch {
        console.warn('[font-mapping] failed to load english font');
      }
    }
    await figma.clientStorage.setAsync('fontMapping', mapping);
    fontService.setMapping(mapping);
    figma.ui.postMessage({ type: 'settings-saved' });
  }

  if (msg.type === 'save-font-mapping') {
    const mapping: FontMapping = {
      arabic: msg.arabic ? { family: msg.arabic.family, style: msg.arabic.style } : null,
      english: msg.english ? { family: msg.english.family, style: msg.english.style } : null,
      arabicStyleId: msg.arabicStyleId ?? undefined,
      englishStyleId: msg.englishStyleId ?? undefined,
    };
    if (mapping.arabic) {
      try { await figma.loadFontAsync(mapping.arabic); } catch {
        console.warn('[font-mapping] failed to load arabic font');
      }
    }
    if (mapping.english) {
      try { await figma.loadFontAsync(mapping.english); } catch {
        console.warn('[font-mapping] failed to load english font');
      }
    }
    await figma.clientStorage.setAsync('fontMapping', mapping);
    fontService.setMapping(mapping);
    figma.ui.postMessage({ type: 'settings-saved' });
  }

};

figma.on('selectionchange', async () => {
  const selection = figma.currentPage.selection;
  figma.ui.postMessage({
    type: 'selection-info',
    nodeCount: selection.length,
    hasSelection: selection.length > 0,
    rtlDisabled: false,
    ltrDisabled: false,
  });
});

import type {
  ValidatedTextNode,
  ValidatedContainer,
  ValidatedChild,
  ValidationConfig,
  QualityIssue,
  QualityReport,
} from '../../shared/types/QualityTypes';
import { FONTS_WITH_ARABIC_SUPPORT } from '../../shared/types/FontTypes';
import { textContainsArabic } from '../../shared/utils/text';

export class QualityValidator {
  validate(config: ValidationConfig): QualityReport {
    const issues: QualityIssue[] = [];
    const totalChecked = config.textNodes.length + config.containers.length;

    for (let i = 0; i < config.textNodes.length; i++) {
      const textIssues = this.checkTextNode(config.textNodes[i], i);
      issues.push(...textIssues);
    }

    for (let i = 0; i < config.containers.length; i++) {
      const containerIssues = this.checkContainer(config.containers[i], i);
      issues.push(...containerIssues);
    }

    const severityWeight: Record<string, number> = { error: 2, warning: 1 };
    const totalWeight = issues.reduce((sum, i) => sum + (severityWeight[i.severity] || 1), 0);
    const maxWeight = totalChecked * 2;
    const score = totalChecked === 0 ? 100 : Math.max(0, Math.round(
      ((maxWeight - totalWeight) / maxWeight) * 100,
    ));

    return { issues, score, hasIssues: issues.length > 0, totalChecked };
  }

  private checkTextNode(node: ValidatedTextNode, index: number): QualityIssue[] {
    const issues: QualityIssue[] = [];

    if (textContainsArabic(node.text)) {
      if (!FONTS_WITH_ARABIC_SUPPORT.has(node.font.family)) {
        issues.push({
          type: 'missing-glyphs',
          severity: 'error',
          index,
          message: `Font "${node.font.family}" may not support Arabic glyphs in "${node.text.slice(0, 20)}"`,
        });
      }
    }

    if (node.autoResize !== 'WIDTH_AND_HEIGHT') {
      issues.push({
        type: 'auto-resize',
        severity: 'warning',
        index,
        message: 'Text node missing WIDTH_AND_HEIGHT auto-resize; text may be clipped',
      });
    }

    return issues;
  }

  private checkContainer(container: ValidatedContainer, index: number): QualityIssue[] {
    const issues: QualityIssue[] = [];

    for (let i = 0; i < container.children.length; i++) {
      const child = container.children[i];

      if (this.isOutOfBounds(child, container)) {
        issues.push({
          type: 'child-out-of-bounds',
          severity: 'error',
          index,
          message: `Child ${i} is out of container bounds (x:${child.x}, w:${child.width}, cw:${container.width})`,
        });
      }

      for (let j = i + 1; j < container.children.length; j++) {
        if (this.rectsOverlap(child, container.children[j])) {
          issues.push({
            type: 'child-overlap',
            severity: 'warning',
            index,
            message: `Children ${i} and ${j} overlap after mirroring`,
          });
        }
      }
    }

    return issues;
  }

  private isOutOfBounds(child: ValidatedChild, container: ValidatedContainer): boolean {
    return (
      child.x < -1 ||
      child.y < -1 ||
      child.x + child.width > container.width + 1 ||
      child.y + child.height > container.height + 1
    );
  }

  private rectsOverlap(a: ValidatedChild, b: ValidatedChild): boolean {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }
}

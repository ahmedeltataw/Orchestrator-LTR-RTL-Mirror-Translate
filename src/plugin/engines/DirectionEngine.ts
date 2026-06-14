import type {
  Direction,
  TextDirection,
  TextAlignmentHorizontal,
} from '../../shared/types/PluginTypes';

export class DirectionEngine {
  getTargetDirection(transformDirection: Direction): TextDirection {
    return transformDirection === 'ltr-to-rtl' ? 'RTL' : 'LTR';
  }

  mapToTextAlignment(direction: TextDirection): TextAlignmentHorizontal {
    return direction === 'RTL' ? 'RIGHT' : 'LEFT';
  }
}

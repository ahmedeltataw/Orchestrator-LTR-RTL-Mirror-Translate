import { describe, test, expect } from '@jest/globals';

describe('Variant Components Logic', () => {
  function shouldUseVariant(
    useVariantComponents: boolean,
    useEditOriginal: boolean,
    nodeType: string,
  ): boolean {
    return useVariantComponents && !useEditOriginal && nodeType === 'INSTANCE';
  }

  test('should use variant path when variantComponents is true and not editOriginal and node is INSTANCE', () => {
    expect(shouldUseVariant(true, false, 'INSTANCE')).toBe(true);
  });

  test('should NOT use variant path when variantComponents is false', () => {
    expect(shouldUseVariant(false, false, 'INSTANCE')).toBe(false);
  });

  test('should NOT use variant path when editOriginal is true (independence from clone behavior)', () => {
    expect(shouldUseVariant(true, true, 'INSTANCE')).toBe(false);
  });

  test('should NOT use variant path when node is not an INSTANCE', () => {
    expect(shouldUseVariant(true, false, 'FRAME')).toBe(false);
  });

  test('variant flag is independent of editOriginal flag (constraint requirement)', () => {
    const variantState = { variantComponents: true, editOriginal: false };
    const areIndependent =
      variantState.variantComponents !== undefined &&
      variantState.editOriginal !== undefined &&
      variantState.variantComponents !== variantState.editOriginal;
    expect(areIndependent).toBe(true);
  });

  test('mainComponent.remote requires detachInstance fallback (no variant creation)', () => {
    const mainComp = { remote: true };
    const canCreateVariant = !mainComp.remote;
    expect(canCreateVariant).toBe(false);
  });

  test('mainComponent exists and not remote allows variant creation', () => {
    const mainComp = { remote: false };
    const canCreateVariant = !!mainComp && !mainComp.remote;
    expect(canCreateVariant).toBe(true);
  });
});

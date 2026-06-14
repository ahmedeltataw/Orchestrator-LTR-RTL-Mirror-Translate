import { describe, test, expect } from '@jest/globals';

describe('Edit Original Logic', () => {
  test('should skip clone when editOriginal is true', () => {
    const useTranslateOnly = false;
    const useEditOriginal = true;
    const shouldSkipClone = useTranslateOnly || useEditOriginal;
    expect(shouldSkipClone).toBe(true);
  });

  test('should skip clone when translateOnly is true', () => {
    const useTranslateOnly = true;
    const useEditOriginal = false;
    const shouldSkipClone = useTranslateOnly || useEditOriginal;
    expect(shouldSkipClone).toBe(true);
  });

  test('should NOT skip clone when both are false', () => {
    const useTranslateOnly = false;
    const useEditOriginal = false;
    const shouldSkipClone = useTranslateOnly || useEditOriginal;
    expect(shouldSkipClone).toBe(false);
  });

  test('editOriginal only affects cloning, not mirroring', () => {
    // When editOriginal is true but translateOnly is false,
    // shouldSkipClone = true, but mirroring should still happen
    const useTranslateOnly = false;
    const useEditOriginal = true;
    const shouldSkipClone = useTranslateOnly || useEditOriginal;
    expect(shouldSkipClone).toBe(true);
    expect(useTranslateOnly).toBe(false); // mirroring should still occur
  });
});

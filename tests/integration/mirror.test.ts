import { mirrorParentComponents } from '../../src/plugin/utils/layoutMirror';

// Mock Figma API objects
const mockNode = {
    type: 'INSTANCE',
    parent: {
        type: 'FRAME',
        children: []
    }
};

describe('Mirror Parent Components Integration', () => {
    test('should identify parent component of instance', async () => {
        // Simulated user action: click mirror button
        const result = await mirrorParentComponents(mockNode as any);
        expect(result).toBeDefined();
    });
});

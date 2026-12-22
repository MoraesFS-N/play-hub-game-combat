import { it, expect } from 'vitest';
import { isGameManifest } from '@play-hub/game-sdk';
import manifest from '../public/game.json';
import { initialRanks } from './rules';
it('confere o manifesto e a composição das tropas', () => {
  expect(isGameManifest(manifest)).toBe(true);
  expect(initialRanks()).toHaveLength(40);
});

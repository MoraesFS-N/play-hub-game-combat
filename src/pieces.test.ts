import { expect, it } from 'vitest';
import { token, countries } from './pieces';
it('mantém as patentes distintas e o verso uniforme', () => {
  for (const country of countries) {
    const portraits = Array.from({ length: 12 }, (_, i) => token(i + 1, country));
    expect(new Set(portraits).size).toBe(12);
    expect(portraits.every((html) => html.includes('data-country="' + country + '"'))).toBe(true);
    expect(token(-1, country)).toBe(token(-1));
    expect(token(-1, country)).not.toContain('portrait');
  }
});

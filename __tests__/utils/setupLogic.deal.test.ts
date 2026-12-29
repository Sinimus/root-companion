import { dealSuitMarkers, dealsRandomSuits } from '@/utils/setupLogic';
import { DEFAULT_SUITS, MAPS } from '@/data/maps';
import { Suit } from '@/types/engine';

describe('Suit marker deal (Law A.1)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('uses Math.random when no random source is injected (A.1)', () => {
    const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0);
    // Law A.1: 12 markers (4 fox, 4 rabbit, 4 mouse) are shuffled and placed 1 per clearing.
    // With every Fisher-Yates swap going to index 0, the deck rotates to:
    // [f, f, f, r, r, r, r, m, m, m, m, f]
    expect(dealSuitMarkers()).toEqual({
      1: 'fox',
      2: 'fox',
      3: 'fox',
      4: 'rabbit',
      5: 'rabbit',
      6: 'rabbit',
      7: 'rabbit',
      8: 'mouse',
      9: 'mouse',
      10: 'mouse',
      11: 'mouse',
      12: 'fox',
    });
    // Law A.1: the default source is Math.random for the shuffle
    expect(randomSpy).toHaveBeenCalled();
  });

  it('leaves the deck in place when every swap picks its own index (A.1)', () => {
    // Law A.1: with swaps j = i the deal keeps the 4 fox, 4 rabbit, 4 mouse marker order
    expect(dealSuitMarkers(() => 0.999999)).toEqual({
      1: 'fox',
      2: 'fox',
      3: 'fox',
      4: 'fox',
      5: 'rabbit',
      6: 'rabbit',
      7: 'rabbit',
      8: 'rabbit',
      9: 'mouse',
      10: 'mouse',
      11: 'mouse',
      12: 'mouse',
    });
  });

  it('does not mutate the shared marker supply (A.1)', () => {
    const before: Suit[] = [...DEFAULT_SUITS];
    dealSuitMarkers(() => 0);
    dealSuitMarkers(() => 0.999999);
    // Law A.1: the 12 markers are a fixed supply reused for each deal
    expect(DEFAULT_SUITS).toEqual(before);
    // Law A.1: the supply is 4 fox, 4 rabbit and 4 mouse markers
    expect(DEFAULT_SUITS.filter((suit) => suit === 'fox')).toHaveLength(4);
    // Law A.1: the supply is 4 fox, 4 rabbit and 4 mouse markers
    expect(DEFAULT_SUITS.filter((suit) => suit === 'rabbit')).toHaveLength(4);
    // Law A.1: the supply is 4 fox, 4 rabbit and 4 mouse markers
    expect(DEFAULT_SUITS.filter((suit) => suit === 'mouse')).toHaveLength(4);
  });

  it('always deals random suits on every variant map (A.1, M.2 to M.4)', () => {
    Object.values(MAPS)
      .filter((map) => map.id !== 'autumn')
      .forEach((map) => {
        // Law A.1 + Appendix M: variant maps follow their setup and deal the suit markers
        expect(dealsRandomSuits(map.id, false)).toBe(true);
      });
  });
});

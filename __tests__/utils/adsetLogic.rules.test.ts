import {
  generateAdSetState,
  getFactionById,
  isChoosable,
  draftOrder,
  AdSetState,
} from '@/utils/adsetLogic';

const seeded = (seed: number) => () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

const ALL_MILITANTS = ['marquise', 'eyrie', 'duchy', 'hundreds', 'keepers'];

describe('AdSet draft rules (Law A.8)', () => {
  describe('faction lookup', () => {
    it('finds a setup card faction and returns undefined for an unknown id', () => {
      // A.8.2: faction setup cards are the factions in FACTIONS_DATA
      expect(getFactionById('marquise')?.id).toBe('marquise');
      // A.8.2: an unknown id is not a faction setup card
      expect(getFactionById('not_a_faction')).toBeUndefined();
    });
  });

  describe('creating the draft pool (A.8.1, A.8.2)', () => {
    it('throws when no militant faction is available for the center pool (A.8.2)', () => {
      // A.8.2: first deal one militant faction setup card to the pool
      expect(() =>
        generateAdSetState(3, {
          random: seeded(1),
          excludedFactionIds: ALL_MILITANTS,
        }),
      ).toThrow('No militant factions available for the pool');
    });

    it('can include both Vagabond setup cards when chosen (A.8.1)', () => {
      const state = generateAdSetState(3, {
        random: seeded(1),
        includeSecondVagabond: true,
        excludedFactionIds: [
          'eyrie',
          'vagabond_1',
          'riverfolk',
          'duchy',
          'corvid',
          'hundreds',
          'keepers',
        ],
      });
      // A.8.1: players choose whether to include one or both Vagabond setup cards
      expect(state.pool).toContain('vagabond_2');
      // A.8.2: one more setup card than players (3 + 1)
      expect(state.pool).toHaveLength(4);
    });

    it('throws for two players when exclusions leave too few militant cards (A.8.2.I)', () => {
      // A.8.2.I: with two players all insurgent cards are removed before dealing;
      // A.8.2: needs 1 militant in the pool + 2 dealt = 3 militant cards
      expect(() =>
        generateAdSetState(2, {
          random: seeded(1),
          excludedFactionIds: ['duchy', 'hundreds', 'keepers'],
        }),
      ).toThrow('Not enough faction setup cards');
    });
  });

  describe('choosing factions (A.8.2.II)', () => {
    const lockedState: AdSetState = {
      pool: ['eyrie', 'cult', 'alliance'],
      lockedFactionId: 'alliance',
    };

    it('unlocks only after a militant faction has been chosen (A.8.2.II)', () => {
      // A.8.2.II: the locked insurgent cannot be chosen unless a militant was chosen
      expect(isChoosable(lockedState, 'alliance', [])).toBe(false);
      // A.8.2.II: an insurgent already chosen does not unlock the locked card
      expect(isChoosable(lockedState, 'alliance', ['cult'])).toBe(false);
      // A.8.2.II: a chosen militant from an earlier turn unlocks the locked card
      expect(isChoosable(lockedState, 'alliance', ['marquise'])).toBe(true);
      // A.8.2.II: an unknown chosen id is not a militant faction
      expect(isChoosable(lockedState, 'alliance', ['not_a_faction'])).toBe(false);
    });

    it('locks nothing when the last dealt card was not an insurgent (A.8.2.II)', () => {
      const unlocked: AdSetState = {
        pool: ['marquise', 'eyrie', 'cult'],
        lockedFactionId: null,
      };
      // A.8.2.II: only a last-dealt insurgent is locked
      expect(isChoosable(unlocked, 'eyrie', [])).toBe(true);
      // A.8.2.II: only the locked card needs a militant chosen first
      expect(isChoosable(unlocked, 'cult', [])).toBe(true);
    });

    it('never chooses a card already removed from the pool (A.8.3)', () => {
      const afterChoice: AdSetState = {
        pool: ['eyrie', 'cult'],
        lockedFactionId: 'alliance',
      };
      // A.8.3: a card can be chosen only from the pool
      expect(isChoosable(afterChoice, 'alliance', ['marquise'])).toBe(false);
    });
  });

  describe('draft order (A.8.3)', () => {
    it('starts with the last player and goes counterclockwise (A.8.3)', () => {
      // A.8.3: last player first, then counterclockwise
      expect(draftOrder(2)).toEqual([1, 0]);
      // A.8.3: last player first, then counterclockwise
      expect(draftOrder(4)).toEqual([3, 2, 1, 0]);
      // A.8.3: last player first, then counterclockwise
      expect(draftOrder(6)).toEqual([5, 4, 3, 2, 1, 0]);
    });
  });
});

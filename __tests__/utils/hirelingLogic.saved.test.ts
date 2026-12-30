import {
  ActiveHirelings,
  endTurnDecay,
  hirelingsToPassOn,
  migrateStoredHirelings,
} from '@/utils/hirelingLogic';

const active = (
  id: string,
  markers: number,
  isPromoted = true,
  gainedThisTurn = false,
): ActiveHirelings => ({ [id]: { id, markers, isPromoted, gainedThisTurn } });

describe('Hireling saved state and end-of-turn rules (Law H.1.3)', () => {
  describe('migrateStoredHirelings old and damaged saves', () => {
    it('defaults a missing isPromoted to true for object saves', () => {
      // hirelingLogic.ts: isPromoted is optional in stored objects, default true
      expect(migrateStoredHirelings({ forest_patrol: { markers: 2 } })).toEqual(
        active('forest_patrol', 2, true, false),
      );
    });

    it('defaults missing isPromoted to true while keeping gainedThisTurn (H.1.3)', () => {
      // H.1.3: a hireling gained this turn keeps its markers, so the flag is preserved
      expect(
        migrateStoredHirelings({ forest_patrol: { markers: 1, gainedThisTurn: true } }),
      ).toEqual(active('forest_patrol', 1, true, true));
    });

    it('reads the old plain number save with 0 markers and lists it to pass on (H.1.3)', () => {
      const migrated = migrateStoredHirelings({ last_dynasty: 0 });
      // hirelingLogic.ts: old Record<string, number> has no flags; default promoted, previous turn
      expect(migrated).toEqual(active('last_dynasty', 0, true, false));
      // H.1.3: a hireling card with no control markers is given to another player
      expect(hirelingsToPassOn(migrated)).toEqual(['last_dynasty']);
    });

    it('keeps unknown hireling ids without crashing', () => {
      // hirelingLogic.ts: the stored id is the key of the active hireling
      expect(migrateStoredHirelings({ old_hireling_card: 2 })).toEqual(
        active('old_hireling_card', 2, true, false),
      );
      // H.1.2: saved control markers are kept as the roll result
      expect(
        migrateStoredHirelings({ old_hireling_card: { markers: 1, isPromoted: false } }),
      ).toEqual(active('old_hireling_card', 1, false, false));
    });

    it('skips damaged stored values of every wrong type', () => {
      const migrated = migrateStoredHirelings({
        good: 2,
        numericString: '2',
        nullMarkers: { markers: null },
        stringMarkers: { markers: '3' },
        booleanMarkers: { markers: true },
        stringPromoted: { markers: 1, isPromoted: 'yes' },
        nullPromoted: { markers: 1, isPromoted: null },
        numberGained: { markers: 1, gainedThisTurn: 1 },
        arrayValue: [1, 2],
        booleanValue: false,
        nestedMarkers: { markers: { value: 2 } },
      });
      // hirelingLogic.ts: anything that is not a number or a valid stored hireling is skipped
      expect(Object.keys(migrated)).toEqual(['good']);
      expect(migrated.good).toEqual({
        id: 'good',
        markers: 2,
        isPromoted: true,
        gainedThisTurn: false,
      });
    });

    it('drops extra fields from a stored hireling object', () => {
      // hirelingLogic.ts: only id, markers, isPromoted and gainedThisTurn are kept
      expect(
        migrateStoredHirelings({
          forest_patrol: {
            markers: 2,
            isPromoted: false,
            gainedThisTurn: true,
            legacyName: 'old',
          },
        }),
      ).toEqual(active('forest_patrol', 2, false, true));
    });

    it('returns an empty record for non-object top level values', () => {
      // hirelingLogic.ts: parsed data that is not an object has no stored hirelings
      expect(migrateStoredHirelings(42)).toEqual({});
      expect(migrateStoredHirelings(true)).toEqual({});
    });
  });

  describe('endTurnDecay and pass on at end of turn (H.1.3)', () => {
    it('decays only hirelings from previous turns and clears the gained mark', () => {
      const state: ActiveHirelings = {
        ...active('forest_patrol', 3, true, true),
        ...active('last_dynasty', 2, false, false),
        ...active('spring_uprising', 0, true, false),
        ...active('flame_bearers', 0, false, true),
      };
      const after = endTurnDecay(state);
      // H.1.3: gained this turn, so no marker is removed (3 stays 3), gained mark clears
      expect(after.forest_patrol).toEqual(active('forest_patrol', 3, true, false).forest_patrol);
      // H.1.3: gained on a previous turn, remove one control marker (2 -> 1)
      expect(after.last_dynasty).toEqual(active('last_dynasty', 1, false, false).last_dynasty);
      // H.1.3: already at 0 markers, stays at 0
      expect(after.spring_uprising).toEqual(
        active('spring_uprising', 0, true, false).spring_uprising,
      );
      // H.1.3: gained this turn at 0 markers, stays at 0 and keeps the mark cleared
      expect(after.flame_bearers).toEqual(active('flame_bearers', 0, false, false).flame_bearers);
      // H.1.3: both 0-marker hirelings must be given to another player
      expect(hirelingsToPassOn(after)).toEqual(['spring_uprising', 'flame_bearers']);
    });

    it('lists no hireling when every active card still has markers (H.1.3)', () => {
      // H.1.3: only cards with no control markers pass on
      expect(hirelingsToPassOn(active('forest_patrol', 1))).toEqual([]);
      // H.1.3: only cards with no control markers pass on
      expect(hirelingsToPassOn({})).toEqual([]);
    });
  });
});

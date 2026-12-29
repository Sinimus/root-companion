import { IClearingDef, IMapDef } from '@/data/maps';
import { clearingsBySuit, cornerClearingIds, suitOf } from '@/utils/mapLogic';
import { Suit } from '@/types/engine';

const clearing = (id: number, defaultSuit: Suit, isCorner = false): IClearingDef => ({
  id,
  x: 0,
  y: 0,
  defaultSuit,
  slots: 1,
  isCorner,
});

const mapOf = (id: string, clearings: IClearingDef[]): IMapDef => ({
  id,
  name: id,
  clearings,
  paths: [],
});

describe('mapLogic edge cases', () => {
  describe('cornerClearingIds', () => {
    it('returns no corners when no clearing is marked as a corner', () => {
      const map = mapOf('plain', [clearing(1, 'fox'), clearing(2, 'rabbit')]);
      // setup texts: corner clearings are the ones flagged as corners
      expect(cornerClearingIds(map)).toEqual([]);
    });

    it('returns only corner ids and sorts them ascending', () => {
      const map = mapOf('mixed', [
        clearing(12, 'fox', true),
        clearing(4, 'rabbit'),
        clearing(1, 'mouse', true),
        clearing(9, 'bird', true),
      ]);
      // mapLogic.ts: corner clearing ids are returned in ascending order
      expect(cornerClearingIds(map)).toEqual([1, 9, 12]);
    });
  });

  describe('suitOf', () => {
    it('falls back to the printed suit when no marker is mapped for the clearing', () => {
      const mouse = clearing(3, 'mouse');
      // M.1 / A.1: Autumn may use the printed suit when no marker overrides it
      expect(suitOf(mouse)).toBe('mouse');
      // Law A.1: an empty mapping leaves the printed suit
      expect(suitOf(mouse, {})).toBe('mouse');
      // Law A.1: a marker dealt to another clearing does not override this one
      expect(suitOf(mouse, { 2: 'fox' })).toBe('mouse');
    });

    it('uses the dealt marker for the clearing even for a bird suit override (A.1)', () => {
      const mouse = clearing(3, 'mouse');
      // Law A.1: the dealt suit marker covers the printed suit symbol
      expect(suitOf(mouse, { 3: 'bird' })).toBe('bird');
    });
  });

  describe('clearingsBySuit', () => {
    it('sorts each suit list ascending and keeps all four suit keys', () => {
      const map = mapOf('foxes', [
        clearing(9, 'fox'),
        clearing(2, 'fox'),
        clearing(5, 'fox'),
        clearing(1, 'fox'),
      ]);
      const bySuit = clearingsBySuit(map);
      // mapLogic.ts: clearing ids per suit are ascending
      expect(bySuit.fox).toEqual([1, 2, 5, 9]);
      // mapLogic.ts: all four suit keys are always present
      expect(bySuit.rabbit).toEqual([]);
      // mapLogic.ts: all four suit keys are always present
      expect(bySuit.mouse).toEqual([]);
      // mapLogic.ts: all four suit keys are always present
      expect(bySuit.bird).toEqual([]);
    });

    it('overrides only the mapped clearings and keeps printed suits for the rest (A.1)', () => {
      const map = mapOf('mixed', [
        clearing(1, 'fox'),
        clearing(2, 'rabbit'),
        clearing(3, 'mouse'),
        clearing(4, 'bird'),
      ]);
      const mapping: Record<number, Suit> = { 2: 'fox', 4: 'mouse' };
      const bySuit = clearingsBySuit(map, mapping);
      // Law A.1: clearing 2 gets the dealt fox marker instead of its printed rabbit
      expect(bySuit.fox).toEqual([1, 2]);
      // Law A.1: clearing 1 and 2 both use fox, so no clearing is rabbit
      expect(bySuit.rabbit).toEqual([]);
      // Law A.1: clearing 3 stays mouse and clearing 4 gets the dealt mouse marker
      expect(bySuit.mouse).toEqual([3, 4]);
      // Law A.1: no clearing got a bird marker or has a printed bird suit
      expect(bySuit.bird).toEqual([]);
    });

    it('ignores mapping keys that are not clearings of the map (A.1)', () => {
      const map = mapOf('one', [clearing(1, 'fox')]);
      const bySuit = clearingsBySuit(map, { 1: 'rabbit', 99: 'bird' });
      // Law A.1: markers are placed one per clearing on the chosen map
      expect(bySuit.rabbit).toEqual([1]);
      // Law A.1: clearing 99 is on another map, so no bird clearing exists here
      expect(bySuit.bird).toEqual([]);
      // Law A.1: clearing 1 was remapped away from fox
      expect(bySuit.fox).toEqual([]);
    });
  });
});

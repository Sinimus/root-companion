import {
  VagabondItem,
  VagabondItemType,
  startingItems,
  refreshCount,
  refresh,
  drawCount,
  itemLimit,
  itemLoad,
  maxRolledHits,
  repairHammerId,
  repair,
  rest,
  trackItemIds,
} from '@/utils/vagabondLogic';

const item = (
  id: string,
  type: VagabondItemType,
  exhausted = false,
  damaged = false,
): VagabondItem => ({ id, type, exhausted, damaged });

describe('Vagabond rules from the Law (Appendix V, 9.2, 9.4 to 9.6)', () => {
  describe('starting items (Appendix V)', () => {
    it('matches every Vagabond character starting set (V.1.1 to V.12.1)', () => {
      const expected: Record<string, VagabondItemType[]> = {
        Thief: ['Boot', 'Torch', 'Tea', 'Sword'], // Law V.1.1
        Tinker: ['Boot', 'Torch', 'Bag', 'Hammer'], // Law V.2.1
        Ranger: ['Boot', 'Torch', 'Crossbow', 'Sword'], // Law V.3.1
        Vagrant: ['Coin', 'Torch', 'Boot'], // Law V.4.1
        Arbiter: ['Boot', 'Torch', 'Sword', 'Sword'], // Law V.5.1
        Scoundrel: ['Boot', 'Boot', 'Torch', 'Crossbow'], // Law V.6.1
        Adventurer: ['Boot', 'Torch', 'Hammer'], // Law V.7.1
        Harrier: ['Coin', 'Torch', 'Sword', 'Crossbow'], // Law V.8.1
        Ronin: ['Boot', 'Boot', 'Torch', 'Sword'], // Law V.9.1
        Cheat: ['Boot', 'Tea', 'Crossbow', 'Torch'], // Law V.10.1
        Gladiator: ['Boot', 'Torch', 'Hammer'], // Law V.11.1
        Jailor: ['Boot', 'Crossbow', 'Torch'], // Law V.12.1
      };
      Object.entries(expected).forEach(([character, items]) => {
        expect({ character, items: startingItems(character).map((i) => i.type) }).toEqual({
          character,
          items,
        });
      });
    });

    it('gives an unknown character no starting items', () => {
      // Appendix V: only the twelve listed Vagabond characters exist
      expect(startingItems('Unknown')).toEqual([]);
      // Appendix V: no character id means no starting items
      expect(startingItems('')).toEqual([]);
    });
  });

  describe('item tracks (9.2.5.I)', () => {
    it('holds at most three items per track and keeps tracks independent', () => {
      const items = [
        item('c1', 'Coin'),
        item('c2', 'Coin'),
        item('c3', 'Coin'),
        item('c4', 'Coin'),
        item('t1', 'Tea'),
        item('t2', 'Tea'),
        item('t3', 'Tea'),
        item('t4', 'Tea'),
        item('b1', 'Bag'),
      ];
      const ids = trackItemIds(items);
      // Law 9.2.5.I: each track holds at most 3 items of its type
      expect(ids).toEqual(new Set(['c1', 'c2', 'c3', 't1', 't2', 't3', 'b1']));
    });
  });

  describe('refresh (9.4.1)', () => {
    it('counts two per face-up tea on the track plus three, capped by the track size (9.4.1, 9.2.5.I)', () => {
      const twoTeas = [item('t1', 'Tea'), item('t2', 'Tea')];
      // Law 9.4.1: two items per face-up tea (4) plus three more
      expect(refreshCount(twoTeas)).toBe(7);

      const fourTeas = [item('t1', 'Tea'), item('t2', 'Tea'), item('t3', 'Tea'), item('t4', 'Tea')];
      // Law 9.2.5.I: only 3 teas fit on the track, then Law 9.4.1 2*3 + 3
      expect(refreshCount(fourTeas)).toBe(9);
    });

    it('does not count a damaged tea, which is in the Damaged box (9.2.7, 9.4.1)', () => {
      // Law 9.4.1: only tea face up on the Refresh track counts; Law 9.2.7 damaged items left it
      expect(refreshCount([item('t1', 'Tea', false, true)])).toBe(3);
    });

    it('flips only the counted number of exhausted items face up (9.4.1)', () => {
      const teas = [item('t1', 'Tea'), item('t2', 'Tea')];
      const boots = Array.from({ length: 10 }, (_, i) => item(`b${i}`, 'Boot', true));
      const after = refresh([...teas, ...boots]);
      // Law 9.4.1: 2*2 + 3 = 7 exhausted items flip face up
      expect(after.filter((i) => i.id.startsWith('b') && !i.exhausted)).toHaveLength(7);
      // Law 9.4.1: the remaining 3 exhausted items stay face down
      expect(after.filter((i) => i.id.startsWith('b') && i.exhausted)).toHaveLength(3);
    });

    it('flips exhausted damaged items face up but leaves them damaged (9.4.1, 9.2.7)', () => {
      const items = [
        item('d1', 'Sword', true, true),
        item('d2', 'Sword', true, true),
        item('d3', 'Sword', true, true),
        item('d4', 'Sword', true, true),
      ];
      const after = refresh(items);
      // Law 9.4.1: three more exhausted items flip face up
      expect(after.filter((i) => !i.exhausted)).toHaveLength(3);
      // Law 9.2.7: refreshed damaged items stay in the Damaged box
      expect(after.every((i) => i.damaged)).toBe(true);
    });
  });

  describe('evening counts (9.6.1, 9.6.2, 9.6.4)', () => {
    it('draws one card plus one per face-up coin on the track, capped at three coins (9.6.2, 9.2.5.I)', () => {
      const coins = [
        item('c1', 'Coin'),
        item('c2', 'Coin'),
        item('c3', 'Coin'),
        item('c4', 'Coin'),
        item('c5', 'Coin', true),
      ];
      // Law 9.6.2: 1 + 1 per face-up coin; Law 9.2.5.I: at most 3 coins are on the track
      expect(drawCount(coins)).toBe(4);
    });

    it('raises the item limit by two per face-up bag, capped at three bags (9.6.4, 9.2.5.I)', () => {
      const bags = [item('b1', 'Bag'), item('b2', 'Bag'), item('b3', 'Bag'), item('b4', 'Bag')];
      // Law 9.6.4: 6 + 2 per face-up bag; Law 9.2.5.I: at most 3 bags are on the track
      expect(itemLimit(bags)).toBe(12);
    });

    it('counts Satchel and Damaged box but not tracks in the item load (9.6.4)', () => {
      const items = [
        item('t1', 'Tea'),
        item('t2', 'Tea'),
        item('t3', 'Tea'),
        item('t4', 'Tea'),
        item('b1', 'Bag'),
        item('s1', 'Sword', false, true),
        item('b2', 'Boot', true),
      ];
      // Law 9.2.5.I: three teas and one bag are on tracks; 9.6.4 counts Satchel + Damaged box = 3
      expect(itemLoad(items)).toBe(3);
    });

    it('rest returns damaged items face up and leaves undamaged items as they are (9.6.1)', () => {
      const items = [
        item('boot', 'Boot', true),
        item('sword', 'Sword', true, true),
        item('tea', 'Tea', false, true),
      ];
      const before = items.map((i) => ({ ...i }));
      const after = rest(items);
      // Law 9.6.1: damaged items move to the Satchel face up
      expect(after[1]).toEqual(item('sword', 'Sword', false, false));
      // Law 9.6.1: damaged face-up item returns face up
      expect(after[2]).toEqual(item('tea', 'Tea', false, false));
      // Law 9.6.1: an undamaged exhausted item is not changed by Rest
      expect(after[0]).toEqual(item('boot', 'Boot', true));
      expect(items).toEqual(before);
    });
  });

  describe('battle and repair (9.2.6, 9.5.7)', () => {
    it('counts only undamaged swords for maximum rolled hits (9.2.6)', () => {
      // Law 9.2.6: no undamaged sword means 0 maximum rolled hits
      expect(maxRolledHits([])).toBe(0);
      // Law 9.2.6: non-sword items do not add rolled hits
      expect(maxRolledHits([item('c', 'Crossbow'), item('h', 'Hammer')])).toBe(0);
      // Law 9.2.6: an undamaged sword face up or face down counts
      expect(maxRolledHits([item('s1', 'Sword'), item('s2', 'Sword', true)])).toBe(2);
    });

    it('repairs nothing when the target is not damaged (9.5.7)', () => {
      const items = [item('boot', 'Boot'), item('hammer', 'Hammer')];
      // Law 9.5.7: Repair moves one damaged item to the Satchel
      expect(repair(items, 'boot')).toBe(items);
      // Law 9.5.7: an unknown item is not a damaged item
      expect(repair(items, 'missing')).toBe(items);
    });

    it('moves a repaired face-up tea onto its track (9.5.7, 9.2.5.I)', () => {
      const items = [item('tea', 'Tea', false, true), item('hammer', 'Hammer')];
      const after = repair(items, 'tea');
      // Law 9.5.7: keeps its current (face-up) side and is no longer damaged
      expect(after[0]).toEqual(item('tea', 'Tea', false, false));
      // Law 9.5.7 + 9.2.5.I: a face-up tea moves to its track
      expect(trackItemIds(after).has('tea')).toBe(true);
      // Law 9.5.7: Repair exhausts one hammer
      expect(after[1]).toEqual(item('hammer', 'Hammer', true));
    });

    it('exhausts only one face-up hammer when several are available (9.5.7)', () => {
      const items = [item('boot', 'Boot', true, true), item('h1', 'Hammer'), item('h2', 'Hammer')];
      const after = repair(items, 'boot');
      // Law 9.5.7: Repair exhausts one hammer, not every hammer
      expect(after[1]).toEqual(item('h1', 'Hammer', true));
      // Law 9.5.7: other hammers stay face up
      expect(after[2]).toEqual(item('h2', 'Hammer'));
      // Law 9.5.7: the damaged boot is repaired
      expect(after[0]).toEqual(item('boot', 'Boot', true, false));
    });

    it('lists the first usable face-up hammer (9.5.7)', () => {
      const items = [item('h1', 'Hammer', true), item('h2', 'Hammer'), item('h3', 'Hammer')];
      // Law 9.5.7: an exhausted hammer cannot pay; the first face-up hammer is usable
      expect(repairHammerId(items, 'boot')).toBe('h2');
    });
  });
});

import {
  type Hoard,
  COMMAND_ITEMS,
  PROWESS_ITEMS,
  TRACK_SIZE,
  addItem,
  hoardStat,
  trackCount,
} from '@/utils/hoardLogic';

const emptyHoard = (): Hoard => ({
  Boot: 0,
  Bag: 0,
  Coin: 0,
  Sword: 0,
  Hammer: 0,
  Crossbow: 0,
  Tea: 0,
});

describe('Hundreds Hoard tracks (Law 14.2.4)', () => {
  it('assigns boot, bag and coins to Command and the other items to Prowess (14.2.4)', () => {
    // Law 14.2.4: Command can hold boot, bag, and coins
    expect([...COMMAND_ITEMS].sort()).toEqual(['Bag', 'Boot', 'Coin']);
    // Law 14.2.4: Prowess can hold hammer, tea, sword, and crossbow
    expect([...PROWESS_ITEMS].sort()).toEqual(['Crossbow', 'Hammer', 'Sword', 'Tea']);
  });

  it('accepts the fourth item on a track and refuses the fifth (14.2.4.I)', () => {
    // Law 14.2.4.II: a full track holds four items
    expect(TRACK_SIZE).toBe(4);
    const three = { ...emptyHoard(), Boot: 1, Bag: 1, Coin: 1 };
    const fourth = addItem(three, 'Boot');
    // Law 14.2.4.I: the gained boot goes into the last empty Command space
    expect(fourth.trackFull).toBe(false);
    // Law 14.2.4.I: Command now has 1 + 1 + 1 + 1 = 4 items
    expect(trackCount(fourth.hoard, COMMAND_ITEMS)).toBe(4);

    const full: Hoard = { ...emptyHoard(), Boot: 1, Bag: 1, Coin: 2 };
    COMMAND_ITEMS.forEach((type) => {
      const result = addItem(full, type);
      // Law 14.2.4.I: no empty space on the full Command track
      expect(result.trackFull).toBe(true);
      // Law 14.2.4.I: the full track unchanged until an item is removed
      expect(result.hoard).toBe(full);
    });
  });

  it('refuses a fifth Prowess item and leaves it unchanged (14.2.4.I)', () => {
    const full: Hoard = { ...emptyHoard(), Sword: 2, Hammer: 1, Tea: 1 };
    PROWESS_ITEMS.forEach((type) => {
      const result = addItem(full, type);
      // Law 14.2.4.I: no empty space on the full Prowess track
      expect(result.trackFull).toBe(true);
      // Law 14.2.4.I: the full track unchanged until an item is removed
      expect(result.hoard).toBe(full);
    });
  });

  it('treats Command and Prowess as independent tracks (14.2.4, 14.2.4.I)', () => {
    const fullCommand: Hoard = { ...emptyHoard(), Boot: 2, Bag: 1, Coin: 1 };
    const sword = addItem(fullCommand, 'Sword');
    // Law 14.2.4.I: a sword goes to the Prowess track, which has empty spaces
    expect(sword.trackFull).toBe(false);
    // Law 14.2.4.I: the sword is on Prowess
    expect(sword.hoard.Sword).toBe(1);
    // Law 14.2.4: Command is still full at 4 items
    expect(trackCount(sword.hoard, COMMAND_ITEMS)).toBe(4);

    const fullProwess: Hoard = { ...emptyHoard(), Sword: 1, Hammer: 1, Crossbow: 1, Tea: 1 };
    const boot = addItem(fullProwess, 'Boot');
    // Law 14.2.4.I: a boot goes to the Command track, which has empty spaces
    expect(boot.trackFull).toBe(false);
    // Law 14.2.4.I: the boot is on Command
    expect(boot.hoard.Boot).toBe(1);
    // Law 14.2.4: Prowess is still full at 4 items
    expect(trackCount(boot.hoard, PROWESS_ITEMS)).toBe(4);
  });

  it('does not mutate the hoard when adding an item (14.2.4.I)', () => {
    const hoard = { ...emptyHoard(), Boot: 1 };
    const before = { ...hoard };
    addItem(hoard, 'Boot');
    // Law 14.2.4.I: adding an item produces the new hoard without changing the old one
    expect(hoard).toEqual(before);
  });

  it('steps the stat by the total items on the track, across item types (14.2.4.II)', () => {
    // Law 14.2.4.II: with one or two items Command has 2
    expect(hoardStat({ ...emptyHoard(), Boot: 1, Bag: 1 }, COMMAND_ITEMS)).toBe(2);
    // Law 14.2.4.II: with three items Command has 3
    expect(hoardStat({ ...emptyHoard(), Boot: 2, Coin: 1 }, COMMAND_ITEMS)).toBe(3);
    // Law 14.2.4.II: with four items Command has 4
    expect(hoardStat({ ...emptyHoard(), Boot: 2, Bag: 1, Coin: 1 }, COMMAND_ITEMS)).toBe(4);

    // Law 14.2.4.II: with no Prowess items Prowess has 1
    expect(hoardStat(emptyHoard(), PROWESS_ITEMS)).toBe(1);
    // Law 14.2.4.II: with one or two Prowess items Prowess has 2
    expect(hoardStat({ ...emptyHoard(), Sword: 1, Tea: 1 }, PROWESS_ITEMS)).toBe(2);
    // Law 14.2.4.II: with three Prowess items Prowess has 3
    expect(hoardStat({ ...emptyHoard(), Sword: 2, Hammer: 1 }, PROWESS_ITEMS)).toBe(3);
    // Law 14.2.4.II: with four Prowess items Prowess has 4
    expect(
      hoardStat({ ...emptyHoard(), Sword: 1, Hammer: 1, Crossbow: 1, Tea: 1 }, PROWESS_ITEMS),
    ).toBe(4);
  });

  it('keeps each track stat independent of the other track (14.2.4.II)', () => {
    const hoard: Hoard = { ...emptyHoard(), Sword: 1, Hammer: 1, Crossbow: 1, Tea: 1 };
    // Law 14.2.4.II: no Command items means Command is 1
    expect(hoardStat(hoard, COMMAND_ITEMS)).toBe(1);
    // Law 14.2.4.II: four Prowess items means Prowess is 4
    expect(hoardStat(hoard, PROWESS_ITEMS)).toBe(4);
  });
});

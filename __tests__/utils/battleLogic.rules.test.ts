import { BattleInput, resolveBattle } from '@/utils/battleLogic';

const makeInput = (overrides: Partial<BattleInput> = {}): BattleInput => ({
  roll: { d1: 3, d2: 1 },
  attackerId: 'marquise',
  defenderId: 'eyrie',
  vagabondSwords: 3,
  attackerWarriors: null,
  defenderWarriors: null,
  isDefenseless: false,
  isAmbush: false,
  isAmbushFoiled: false,
  armorersActive: false,
  sappersActive: false,
  brutalTacticsActive: false,
  commandWarrenActive: false,
  hasCorvidPlot: false,
  keeperHasRelic: false,
  hundredsWrathful: false,
  hundredsWarlord: false,
  hundredsStubborn: false,
  hundredsLoot: false,
  eyrieCommander: false,
  ...overrides,
});

const resolve = (overrides: Partial<BattleInput>) => resolveBattle(makeInput(overrides));

describe('Battle rules interactions (Law of Root 4.3 and faction rules)', () => {
  it('caps rolled hits by warriors and adds extra hits after the cap (4.3.3.I, 4.3.5.I)', () => {
    const attackerSide = resolve({
      attackerWarriors: 1,
      brutalTacticsActive: true,
      roll: { d1: 3, d2: 2 },
    });
    // Law 4.3.3.I: max rolled hits equals the 1 attacking warrior
    // Law 4.3.5.I: the Brutal Tactics extra hit is not limited by warriors
    expect(attackerSide.attackerHits).toBe(2);
    // Law 4.3.3: defender deals the lower roll
    expect(attackerSide.defenderHits).toBe(2);

    const defenderSide = resolve({
      defenderWarriors: 1,
      sappersActive: true,
      roll: { d1: 3, d2: 3 },
    });
    // Law 4.3.3.I: max rolled hits equals the 1 defending warrior
    // Law 4.3.5.I: the Sappers extra hit is not limited by warriors
    expect(defenderSide.defenderHits).toBe(2);
    // Law 4.3.3: attacker deals the higher roll
    expect(defenderSide.attackerHits).toBe(3);
  });

  it('caps both sides rolled hits when both have few warriors (4.3.3.I)', () => {
    const result = resolve({
      attackerWarriors: 1,
      defenderWarriors: 2,
      roll: { d1: 3, d2: 3 },
    });
    // Law 4.3.3.I: attacker is limited to 1 warrior
    expect(result.attackerHits).toBe(1);
    // Law 4.3.3.I: defender is limited to 2 warriors
    expect(result.defenderHits).toBe(2);
  });

  it('deals extra hits from Sappers and Defenseless with zero defending warriors (cards.ts std_sappers, 4.3.5.I)', () => {
    const result = resolve({
      defenderWarriors: 0,
      isDefenseless: true,
      sappersActive: true,
      roll: { d1: 3, d2: 2 },
    });
    // Law 4.3.3: attacker rolled 3, plus Law 4.3.5.II Defenseless extra hit
    expect(result.attackerHits).toBe(4);
    // cards.ts std_sappers: Sappers deals an extra hit, Law 4.3.5.I not limited by warriors
    expect(result.defenderHits).toBe(1);
  });

  it('gives the Eyrie Commander extra hit only when the Eyrie attack (7.8.3)', () => {
    const attacking = resolve({
      attackerId: 'eyrie',
      eyrieCommander: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 7.8.3: in battle as attacker, deal an extra hit
    expect(attacking.attackerHits).toBe(4);
    // Law 4.3.3: defender deals the lower roll
    expect(attacking.defenderHits).toBe(1);

    const defending = resolve({
      attackerId: 'marquise',
      defenderId: 'eyrie',
      eyrieCommander: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 7.8.3: Commander only applies as attacker
    expect(defending.attackerHits).toBe(3);
    // Law 7.8.3: no extra hit for a defending Eyrie
    expect(defending.defenderHits).toBe(1);
  });

  it('adds Corvid Embedded Agents extra hit as defender even when defenseless (13.2.5)', () => {
    const defending = resolve({
      attackerId: 'marquise',
      defenderId: 'corvid',
      hasCorvidPlot: true,
      isDefenseless: true,
      roll: { d1: 2, d2: 2 },
    });
    // Law 4.3.3: 2 rolled hits, plus Law 4.3.5.II Defenseless extra hit
    expect(defending.attackerHits).toBe(3);
    // Law 13.2.5: facedown plot deals an extra hit even when defenseless
    expect(defending.defenderHits).toBe(1);

    const attacking = resolve({
      attackerId: 'corvid',
      defenderId: 'marquise',
      hasCorvidPlot: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 13.2.5: Embedded Agents only applies as defender
    expect(attacking.attackerHits).toBe(3);
    // Law 13.2.5: no extra hit for an attacking Corvid
    expect(attacking.defenderHits).toBe(1);
  });

  it('lets Keepers Devout Knights ignore the first hit taken as attacker (15.2.4)', () => {
    const result = resolve({
      attackerId: 'keepers',
      defenderId: 'marquise',
      keeperHasRelic: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 4.3.3: attacker rolls 3
    expect(result.attackerHits).toBe(3);
    // Law 15.2.4: the Keepers ignore the first hit they take
    expect(result.defenderHits).toBe(0);
    expect(result.notes).toContain('DEVOUT KNIGHTS: Keepers ignore 1 hit taken.');

    const withoutRelic = resolve({
      attackerId: 'keepers',
      defenderId: 'marquise',
      keeperHasRelic: false,
      roll: { d1: 3, d2: 1 },
    });
    // Law 15.2.4: without a relic the Keepers ignore nothing
    expect(withoutRelic.defenderHits).toBe(1);
  });

  it('lets Keepers attacker ignore one ambush hit but no further hits (15.2.4)', () => {
    const result = resolve({
      attackerId: 'keepers',
      defenderId: 'marquise',
      keeperHasRelic: true,
      isAmbush: true,
      roll: { d1: 3, d2: 2 },
    });
    // Law 4.3.1.II: ambush deals 2 immediate hits, plus Law 4.3.3 lower roll 2
    // Law 15.2.4: ignore one hit from the ambush, but do not ignore further hits
    expect(result.defenderHits).toBe(3);
    // Law 4.3.3: attacker dealt 3 rolled hits
    expect(result.attackerHits).toBe(3);
  });

  it('Devout Knights requires at least one Keeper warrior in the clearing (15.2.4)', () => {
    const defenseless = resolve({
      attackerId: 'marquise',
      defenderId: 'keepers',
      keeperHasRelic: true,
      isDefenseless: true,
      defenderWarriors: 0,
      roll: { d1: 3, d2: 2 },
    });
    // Law 15.2.4: no Keeper warrior in the clearing of battle, so no hit is ignored
    // Law 4.3.5.II: defenseless defender gives the attacker +1 extra hit (3 rolled + 1)
    expect(defenseless.attackerHits).toBe(4);

    const noWarriors = resolve({
      attackerId: 'marquise',
      defenderId: 'keepers',
      keeperHasRelic: true,
      defenderWarriors: 0,
      roll: { d1: 3, d2: 2 },
    });
    // Law 15.2.4: no Keeper warrior in the clearing of battle, so no hit is ignored
    expect(noWarriors.attackerHits).toBe(3);

    const keepersAttack = resolve({
      attackerId: 'keepers',
      defenderId: 'marquise',
      keeperHasRelic: true,
      attackerWarriors: 0,
      roll: { d1: 3, d2: 2 },
    });
    // Law 15.2.4: no Keeper warrior in the clearing of battle, so no hit is ignored
    expect(keepersAttack.defenderHits).toBe(2);
  });

  it('lets Stubborn Hundreds defender ignore the first hit taken (14.7.7)', () => {
    const result = resolve({
      attackerId: 'marquise',
      defenderId: 'hundreds',
      hundredsStubborn: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.7.7: in the warlord clearing, ignore the first hit taken
    expect(result.attackerHits).toBe(2);
    // Law 4.3.3: defender deals the lower roll
    expect(result.defenderHits).toBe(1);
  });

  it('Stubborn ignores the first hit taken also as attacker in the warlord clearing (14.7.7)', () => {
    const result = resolve({
      attackerId: 'hundreds',
      defenderId: 'marquise',
      hundredsStubborn: true,
      hundredsWarlord: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.7.7: in battle in your warlord clearing, you ignore the first hit you take
    expect(result.defenderHits).toBe(0);
  });

  it('does not reduce hits for a Stubborn Hundreds attacker without the warlord (14.7.7)', () => {
    const result = resolve({
      attackerId: 'hundreds',
      defenderId: 'marquise',
      hundredsStubborn: true,
      hundredsWarlord: false,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.7.7: without the warlord in the clearing, the first hit is not ignored
    expect(result.defenderHits).toBe(1);
  });

  it('does not combine Devout Knights and Stubborn on the same side (14.7.7)', () => {
    const bothFlags = resolve({
      attackerId: 'marquise',
      defenderId: 'hundreds',
      hundredsStubborn: true,
      keeperHasRelic: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.7.7: ignore the first hit taken; at most one such ignore applies
    expect(bothFlags.attackerHits).toBe(2);

    const keepersAttackHundreds = resolve({
      attackerId: 'keepers',
      defenderId: 'hundreds',
      keeperHasRelic: true,
      hundredsStubborn: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.7.7: the defending Hundreds ignore the first hit they take
    expect(keepersAttackHundreds.attackerHits).toBe(2);
    // Law 15.2.4: the attacking Keepers ignore the first hit they take
    expect(keepersAttackHundreds.defenderHits).toBe(0);
  });

  it('lets Armorers ignore only rolled hits, keeping extra hits (cards.ts std_armorers, 4.3.5.I)', () => {
    const result = resolve({
      defenderId: 'eyrie',
      armorersActive: true,
      isDefenseless: true,
      brutalTacticsActive: true,
      sappersActive: false,
      roll: { d1: 3, d2: 2 },
    });
    // cards.ts std_armorers: ignore all rolled hits taken (3 ignored)
    // Law 4.3.5.II + cards.ts std_brutal: two extra hits still land
    expect(result.attackerHits).toBe(2);
    // Law 4.3.5.II: no defending warriors, so the defender deals no rolled hits
    expect(result.defenderHits).toBe(0);

    const withSappers = resolve({
      defenderId: 'eyrie',
      armorersActive: true,
      sappersActive: true,
      roll: { d1: 3, d2: 2 },
    });
    // cards.ts std_armorers: attacker rolled hits ignored
    expect(withSappers.attackerHits).toBe(0);
    // Law 4.3.3 lower roll 2, plus cards.ts std_sappers extra hit
    expect(withSappers.defenderHits).toBe(3);
  });

  it('never returns negative hits when ignoring hits with no hits dealt (4.3.5.III)', () => {
    const stubborn = resolve({
      attackerId: 'marquise',
      defenderId: 'hundreds',
      hundredsStubborn: true,
      roll: { d1: 0, d2: 0 },
    });
    // Law 14.7.7 + 4.3.5.III: there is no first hit to ignore
    expect(stubborn.attackerHits).toBe(0);

    const keepers = resolve({
      attackerId: 'keepers',
      defenderId: 'marquise',
      keeperHasRelic: true,
      roll: { d1: 0, d2: 0 },
    });
    // Law 15.2.4 + 4.3.5.III: there is no first hit to ignore
    expect(keepers.defenderHits).toBe(0);
  });

  it('treats a Vagabond defender with one sword as not defenseless and caps hits at that sword (9.2.4, 9.2.6)', () => {
    const result = resolve({
      defenderId: 'vagabond_1',
      vagabondSwords: 1,
      roll: { d1: 2, d2: 2 },
    });
    // Law 4.3.3: attacker deals the 2 rolled hits
    expect(result.attackerHits).toBe(2);
    // Law 9.2.6: maximum rolled hits equals the 1 undamaged sword
    expect(result.defenderHits).toBe(1);
    // Law 9.2.4: with an undamaged sword the Vagabond is not defenseless
    expect(result.notes).not.toContain(
      'Vagabond without an undamaged sword is defenseless (9.2.4).',
    );
  });

  it('lets a defenseless Vagabond defender still play an ambush (9.2.4, 4.3.1.II)', () => {
    const result = resolve({
      defenderId: 'vagabond_1',
      vagabondSwords: 0,
      isAmbush: true,
      roll: { d1: 2, d2: 1 },
    });
    // Law 4.3.3: attacker rolled 2, plus Law 4.3.5.II Defenseless extra hit
    expect(result.attackerHits).toBe(3);
    // Law 4.3.1.II: ambush deals 2 immediate hits; 9.2.4 no swords = no rolled hits
    expect(result.defenderHits).toBe(2);
  });

  it('caps a Vagabond attacker with zero swords at 0 and keeps extra hits (9.2.6, 4.3.5.I)', () => {
    const result = resolve({
      attackerId: 'vagabond_1',
      vagabondSwords: 0,
      brutalTacticsActive: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 9.2.6: 0 undamaged swords means 0 rolled hits
    // cards.ts std_brutal + Law 4.3.5.I: the extra hit still lands
    expect(result.attackerHits).toBe(1);
    // Law 4.3.3: defender deals the lower roll
    expect(result.defenderHits).toBe(1);
  });

  it('keeps ambush hits off the warrior cap and drops them when foiled (4.3.1.I, 4.3.1.II)', () => {
    const ambushed = resolve({
      attackerWarriors: 2,
      isAmbush: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 4.3.3.I: attacker rolled hits capped at 2 warriors
    expect(ambushed.attackerHits).toBe(2);
    // Law 4.3.3 lower roll 1 + Law 4.3.1.II 2 ambush hits (extra hits not capped)
    expect(ambushed.defenderHits).toBe(3);

    const foiled = resolve({
      attackerWarriors: 2,
      isAmbush: true,
      isAmbushFoiled: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 4.3.3.I: attacker rolled hits capped at 2 warriors
    expect(foiled.attackerHits).toBe(2);
    // Law 4.3.1.I: the foiled ambush deals no hits
    expect(foiled.defenderHits).toBe(1);
    expect(foiled.notes).not.toContain(
      'Ambush may remove every attacking warrior; then the battle ends (4.3.1.II).',
    );
  });

  it('lets Looters drop rolled hits but keep every extra hit (14.2.5)', () => {
    const brutal = resolve({
      attackerId: 'hundreds',
      defenderId: 'marquise',
      hundredsLoot: true,
      brutalTacticsActive: true,
      roll: { d1: 3, d2: 2 },
    });
    // Law 14.2.5: no rolled hits, but Law 4.3.5.I extra hits still land
    expect(brutal.attackerHits).toBe(1);
    // Law 14.2.5: the defender still deals rolled hits
    expect(brutal.defenderHits).toBe(2);

    const defenseless = resolve({
      attackerId: 'hundreds',
      defenderId: 'marquise',
      hundredsLoot: true,
      isDefenseless: true,
      roll: { d1: 3, d2: 2 },
    });
    // Law 14.2.5: no rolled hits; Law 4.3.5.II Defenseless extra hit still lands
    expect(defenseless.attackerHits).toBe(1);
    // Law 4.3.5.II: no defending warriors, no rolled hits
    expect(defenseless.defenderHits).toBe(0);
  });

  it('keeps Looters rolled hits against a defenseless Vagabond because the Vagabond cannot be looted (14.2.5, 9.2.4)', () => {
    const result = resolve({
      attackerId: 'hundreds',
      defenderId: 'vagabond_1',
      vagabondSwords: 0,
      hundredsLoot: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.2.5: they cannot loot the Vagabond; attacker rolled 3
    // Law 4.3.5.II: defenseless Vagabond gives the attacker an extra hit
    expect(result.attackerHits).toBe(4);
    // Law 9.2.4 + 9.2.6: no undamaged sword means no rolled hits
    expect(result.defenderHits).toBe(0);
  });

  it('grants Wrathful only to a Hundreds attacker with its warlord (14.7.8)', () => {
    const wrathful = resolve({
      attackerId: 'hundreds',
      defenderId: 'marquise',
      hundredsWarlord: true,
      hundredsWrathful: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.7.8: as attacker in the warlord clearing, deal an extra hit
    expect(wrathful.attackerHits).toBe(4);
    // Law 4.3.3: defender deals the lower roll
    expect(wrathful.defenderHits).toBe(1);

    const noWarlord = resolve({
      attackerId: 'hundreds',
      defenderId: 'marquise',
      hundredsWarlord: false,
      hundredsWrathful: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.7.8: no warlord in the clearing, so no extra hit
    expect(noWarlord.attackerHits).toBe(3);

    const defender = resolve({
      attackerId: 'marquise',
      defenderId: 'hundreds',
      hundredsWarlord: true,
      hundredsWrathful: true,
      roll: { d1: 3, d2: 1 },
    });
    // Law 14.7.8: Wrathful only applies as attacker
    expect(defender.defenderHits).toBe(1);
  });

  it('adds no hits for Command Warren and only notes the timing (cards.ts std_command)', () => {
    const result = resolve({ commandWarrenActive: true, roll: { d1: 3, d2: 1 } });
    // Law 4.3.3: higher roll to attacker
    expect(result.attackerHits).toBe(3);
    // Law 4.3.3: lower roll to defender
    expect(result.defenderHits).toBe(1);
    // cards.ts std_command: battle at start of Daylight, no combat modifier
    expect(result.notes).toContain('Command Warren: Battle can occur at start of Daylight phase.');
  });

  it('caps both sides to 0 rolled hits with no warriors but still deals the Defenseless hit (4.3.3.I, 4.3.5.II)', () => {
    const result = resolve({
      attackerWarriors: 0,
      defenderWarriors: 0,
      isDefenseless: true,
      roll: { d1: 3, d2: 3 },
    });
    // Law 4.3.5.II: the attacker deals one extra hit on top of 0 rolled hits
    expect(result.attackerHits).toBe(1);
    // Law 4.3.3.I: 0 defending warriors means 0 rolled hits
    expect(result.defenderHits).toBe(0);
  });

  it('swaps the rolls for an Alliance defender before applying caps (8.2.2, 4.3.3.I)', () => {
    const result = resolve({
      attackerId: 'marquise',
      defenderId: 'alliance',
      defenderWarriors: 1,
      roll: { d1: 3, d2: 1 },
    });
    // Law 8.2.2: attacker deals the lower roll 1
    expect(result.attackerHits).toBe(1);
    // Law 8.2.2: defender deals the higher roll 3, Law 4.3.3.I capped at 1 warrior
    expect(result.defenderHits).toBe(1);
  });

  it('gives equal hits for equal rolls (4.3.3)', () => {
    const result = resolve({ roll: { d1: 2, d2: 2 } });
    // Law 4.3.3: equal rolls deal the same number of hits
    expect(result.attackerHits).toBe(2);
    // Law 4.3.3: equal rolls deal the same number of hits
    expect(result.defenderHits).toBe(2);
  });
});

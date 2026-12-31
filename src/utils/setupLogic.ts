// Map setup, Law of Root A.1.

import { DEFAULT_SUITS } from '@/data/maps';
import { Suit } from '@/types/engine';

// A.1: on a variant map (Appendix M: Winter, Lake, Mountain) the 12 suit markers are always
// shuffled face down and dealt one per clearing; on Autumn they are optional
export function dealsRandomSuits(mapId: string, randomSuitsChosen: boolean): boolean {
  return randomSuitsChosen || mapId !== 'autumn';
}

// A.1: shuffle the 12 suit markers (Fisher-Yates) and deal one per clearing,
// in id order 1..12. The random source can be injected for tests.
export function dealSuitMarkers(random: () => number = Math.random): Record<number, Suit> {
  const deck = [...DEFAULT_SUITS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const mapping: Record<number, Suit> = {};
  deck.forEach((suit, i) => {
    mapping[i + 1] = suit;
  });
  return mapping;
}

// A.6.5 step 2: how many of the three hirelings are flipped to their Demoted side
// (3 players: one, 4 players: two, 5 or more: all three; 2 players: none)
export function demotedHirelingCount(playerCount: number): number {
  if (playerCount >= 5) return 3;
  if (playerCount === 4) return 2;
  if (playerCount === 3) return 1;
  return 0;
}

// Flip that many of the hirelings, chosen at random (Fisher-Yates); the order of the input is kept
export function pickDemotedHirelings(
  hirelingIds: readonly string[],
  playerCount: number,
  random: () => number = Math.random,
): string[] {
  const order = [...hirelingIds];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const demoted = new Set(order.slice(0, demotedHirelingCount(playerCount)));
  return hirelingIds.filter((id) => demoted.has(id));
}

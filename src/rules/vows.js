// Lasting choices. A vow is made on the way up: something now, something else later, and it stays on the map until it comes due.
// A keepsake is what an ending leaves you. One can be taken along on any later expedition.
const all = (t, n) => { for (const d of t.party) d.hp = Math.max(1, d.hp + n); };
export const VOWS = {
  rope: { name: 'Buy a long rope', now: 'Lose 5 scrap.', later: 'In the last fight, wind does not move your party.', need: t => t.scrap >= 5, do: t => { t.scrap -= 5; } },
  beacon: { name: 'Light the beacon', now: 'The next fight is an ambush: one creature more.', later: 'Help sees it. Everyone starts the last fight rested and blocking 2.', do: t => { t.flags.ambush = true; } },
  silver: { name: 'Take the altar silver', now: 'Gain 11 scrap.', later: 'The last fight has one creature more.', do: t => { t.scrap += 11; } },
  shutters: { name: 'Nail the shutters', now: 'Everyone loses 2 health.', later: 'In every room after this, the wind rests every other round.', do: t => { all(t, -2); } },
  bell: { name: 'Ring the low bell', now: 'Everyone heals fully and every wound closes.', later: 'It wakes the Organist, who will have a fifth more health.', do: t => { for (const d of t.party) d.wound = 0; all(t, 99); } },
  teacher: { name: 'Sit with the stone teacher', now: 'Everyone can learn something new, right away.', later: 'The lesson is long. Every fight after this has one late creature more.', need: t => t.points < 4, do: t => { t.points++; } },
};
export const vowed = (t, k) => !!t.vows?.includes(k);
// What earlier choices still have in store, for the map
export const PENDING = { millhands: 'The millhands went ahead. The last fight has one creature fewer.', crackedMill: 'The Miller has 15% less health.', wokeRoot: 'The Old Root has a fifth more health.', friend: 'Somebody owes you help.', ferry: 'The ferryman will remember you.', apprentice: 'The brass girl will remember you.', choir: 'The choir is thawing. They will sing for you at the top.', vaneKey: 'You have the key to the Weathercock. It has a quarter less health.', goat: 'The goat is following you.' };
export const KEEPSAKES = {
  stop: { name: 'Anchor Pin', from: 'The Quiet', text: 'Late creatures arrive a round later.' },
  keep: { name: 'Miller\'s Coat', from: 'New Hands', text: 'Every fight pays 2 more scrap.' },
  free: { name: 'Millhands\' Basket', from: 'The Long Way Up', text: 'Start with 2 more salves.' },
  hush: { name: 'Organ Key', from: 'Still Air', text: 'Gaps cost your delvers 2 health instead of 4.' },
  play: { name: 'Tuning Fork', from: 'A Gentler Tune', text: 'Everyone heals 1 more after each fight.' },
  choir: { name: 'Choir Scarf', from: 'Forty Voices', text: 'Everyone blocks 1 in the first round of each fight.' },
};

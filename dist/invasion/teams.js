// The four squads of the player's army: who leads them, what they are good at, and how the lost leaders are found. Pure, tested in tests/.
export const CAP = 16; // the most soldiers in the city at once
export const LIFTED = 8; // as many fit on the lift to the basement; the others take the back stairs
// size: soldiers with the leader; hp: leader and trooper; burst: rounds; aim: how often a well aimed round hits; tall: size of the leader and the troopers; draw: metres by which wardens think they are nearer;
// rocket: seconds between rockets; doctor: how much faster they help somebody up, open doors and recover; heavy: they wear the Sentinel's armour, which has shorter legs, so `tall` counts for more. where: where the leader waits until found.
export const TEAMS = [
  {
    id: 'okafor',
    leader: 'Sergeant Okafor',
    short: 'Okafor',
    rank: 'Sergeant',
    what: 'Riflemen',
    about: 'Good at everything. The first to arrive.',
    color: 0x3fa9ff,
    size: 4,
    hp: [120, 75],
    burst: 3,
    aim: 0.5,
    tall: [1.03, 1.03],
    draw: 0,
  },
  {
    id: 'kowalski',
    leader: 'Tiny Kowalski',
    short: 'Tiny',
    rank: 'Corporal',
    what: 'Heavies',
    about: 'They stand where you put them, and wardens shoot at them first.',
    color: 0xffa31f,
    size: 3,
    hp: [210, 130],
    burst: 8,
    aim: 0.4,
    tall: [1.07, 0.99],
    draw: 7,
    heavy: true,
    signal:
      'A weak signal from a cell of the Guest House, five blocks west of the middle of the city. Somebody large is humming.',
  },
  {
    id: 'vex',
    leader: 'Vex',
    short: 'Vex',
    rank: 'Specialist',
    what: 'Rocketeers',
    about: 'Rockets, whenever nobody of ours is close to the target. Vex checks. Mostly.',
    color: 0xff4a36,
    size: 3,
    hp: [110, 70],
    burst: 2,
    aim: 0.45,
    tall: [0.97, 1.01],
    draw: 0,
    rocket: 9,
    signal:
      'A signal from below: the platform under Subway Square, just south of City Hall. Passengers have begun to leave coins.',
  },
  {
    id: 'marlowe',
    leader: 'Doc Marlowe',
    short: 'Doc',
    rank: 'Doctor',
    what: 'Engineers',
    about: 'They help the wounded up twice as fast, open doors, and patch everybody near them.',
    color: 0x4fd06a,
    size: 3,
    hp: [110, 75],
    burst: 3,
    aim: 0.42,
    tall: [1.0, 1.0],
    draw: 0,
    doctor: 2,
    signal: 'A signal from the permit office in City Hall. It has been in the queue since Tuesday.',
  },
];
export const teamOf = (id) => TEAMS.findIndex((t) => t.id === id);
export const leaderTeam = (name) => TEAMS.findIndex((t) => t.leader === name);
// Where each follower walks: metres to the player's right, and behind. Never in front, where the player shoots.
const NEAR = [
  [1.8, 0.7],
  [-1.9, 1.1],
  [3.1, 2.5],
  [-3.2, 2.9],
  [1.5, 3.4],
  [-1.4, 4],
  [2.9, 5],
  [-2.9, 5.4],
];
export const place = (i) => {
  if (i < NEAR.length) return NEAR[i];
  const k = i - NEAR.length,
    row = Math.floor(k / 4);
  return [-3.6 + (k % 4) * 2.4, 7 + row * 1.7];
};
// Which of the next soldiers to beam in. here: [{team, leader}] in the city; found: ids of squads whose leader has been found; gone: names of leaders who cannot come. Returns [{team, leader}].
// limit: how many there can be; if not everybody fits, leaders come first.
export function missing(here, found, gone = [], limit = CAP) {
  const out = [];
  TEAMS.forEach((t, i) => {
    if (!found.includes(t.id)) return;
    const L = here.filter((q) => q.team === i);
    if (!L.some((q) => q.leader) && !gone.includes(t.leader)) out.push({ team: i, leader: true });
    for (let n = L.filter((q) => !q.leader).length; n < t.size - 1; n++) out.push({ team: i, leader: false });
  });
  const n = Math.max(0, limit - here.length);
  if (out.length > n) out.sort((a, b) => b.leader - a.leader || a.team - b.team);
  return out.slice(0, n);
}
// Whether a rocket may be fired at a place: far enough from whoever fires, and nobody of ours near where it lands. ours: [{x, z}].
export const clearOf = (from, at, ours, near = 7.5, min = 10) =>
  Math.hypot(from.x - at.x, from.z - at.z) >= min && !ours.some((q) => Math.hypot(q.x - at.x, q.z - at.z) < near);

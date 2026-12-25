// The first minutes: one idea at a time, when it is needed, and wardens who are not at their best yet.
// Pure: LESSONS, pick(), ease(). Lessons shows them, one after the other.
// when: whether this is the moment for it. done: the player has got it. s: {mission, progress, walked, person, watch, suspicion, exposed, chasing}.
export const LESSONS = [
  {
    id: 'chase',
    urgent: true,
    text: "They know! Run round a corner or into a building, or press E at a dumpster to hide. Out of everybody's sight for a few seconds, you are forgotten.",
    touch:
      "They know! Run round a corner or into a building, or tap Interact at a dumpster to hide. Out of everybody's sight for a few seconds, you are forgotten.",
    when: (s) => s.exposed,
    done: (s) => !s.exposed,
  },
  {
    id: 'walk',
    text: 'W A S D to walk, the mouse to look around. Follow the marker down to the city.',
    touch: 'Walk with the left circle, drag to look around. Follow the marker down to the city.',
    when: (s) => s.mission === 'words',
    done: (s) => s.walked > 15,
  },
  {
    id: 'talk',
    text: 'Go up to somebody and press E to talk. They will think you are one of them.',
    touch: 'Go up to somebody and tap Interact to talk. They will think you are one of them.',
    when: (s) => s.mission === 'words' && s.person,
    done: (s) => s.progress > 0 || s.mission !== 'words',
  },
  {
    id: 'eyes',
    text: 'The eyes at the top right open as they get suspicious. Walk, keep your hands empty and do not stand too close. They close by themselves.',
    when: (s) => s.suspicion > 14 && s.watch > 0 && !s.exposed,
    done: (s) => s.suspicion < 4,
  },
  {
    id: 'gaze',
    text: 'Stop a few steps away and keep somebody in the middle of the view until you have noted what they do.',
    when: (s) => s.mission === 'watching',
    done: (s) => s.progress > 0 || s.mission !== 'watching',
  },
  {
    id: 'customs',
    text: 'Residents mention their customs when you talk to them. J opens your notebook, where they are written down.',
    touch: 'Residents mention their customs when you talk to them. They are written down in your notebook.',
    when: (s) => s.mission === 'manners',
    done: (s) => s.mission !== 'manners',
  },
  {
    id: 'mimic',
    text: 'Stand near somebody who is busy, let go of the other keys and hold Q.',
    touch: 'Stand near somebody who is busy and hold the Mimic button.',
    when: (s) => s.mission === 'mimic',
    done: (s) => s.progress > 1 || s.mission !== 'mimic',
  },
  {
    id: 'search',
    text: 'The marker shows where to search. Press E there and stay close, while nobody looks. If they do, wait or mimic.',
    touch:
      'The marker shows where to search. Tap Interact there and stay close, while nobody looks. If they do, wait or mimic.',
    when: (s) => s.mission === 'shelf',
    done: (s) => s.mission !== 'shelf',
  },
  {
    id: 'wheel',
    text: 'Hold Tab: time crawls, and the wheel shows what you can take in your hands. Point at something and let go. Everything else on the screen comes back meanwhile.',
    touch: 'Tap what you hold, at the bottom, to choose something else from the wheel.',
    when: (s) => !['words', 'watching'].includes(s.mission) && !s.exposed,
    done: (s) => s.tooled,
  },
  {
    id: 'throw',
    text: 'Small things can be picked up with E. Hold the mouse button and let go to throw. Glass breaks, and wardens go to see what that was.',
    touch:
      'Small things can be picked up with Interact. Hold Throw and let go. Glass breaks, and wardens go to see what that was.',
    when: (s) => s.small && s.mission !== 'words' && !s.exposed,
    done: (s) => !!s.threw,
  },
  {
    id: 'motorbike',
    text: 'W goes, Space brakes. The faster you ride, the wider the curve, and walls do not move: above a certain speed you go on without the motorbike.',
    touch:
      'Push the stick forward to go, pull it back to brake. The faster you ride, the wider the curve. Walls do not move.',
    when: (s) => s.moto,
    done: (s) => s.rode,
  },
  {
    id: 'wardrobe',
    text: 'Your wardrobe. E opens it: face, hair and clothes are up to you. The aliens all look like somebody. So should you.',
    touch:
      'Your wardrobe. Interact opens it: face, hair and clothes are up to you. The aliens all look like somebody. So should you.',
    when: (s) => s.closet,
    done: (s) => s.looked,
  },
  {
    id: 'behind',
    text: 'Y shows you from behind, over your own shoulder. Press it again for your own eyes.',
    touch: 'View shows you from behind, over your own shoulder. Tap it again for your own eyes.',
    when: (s) => s.styled,
    done: (s) => s.behind,
  },
  {
    id: 'owner',
    text: 'A red board: this shop is for sale. E shows what it costs. It pays you back within two weeks, if there is something on the shelves.',
    touch:
      'A red board: this shop is for sale. Interact shows what it costs. It pays you back within two weeks, if there is something on the shelves.',
    when: (s) => s.sale,
    done: (s) => s.owner,
  },
  {
    id: 'listen',
    text: 'Those two are talking. Stay near enough to hear them, but not beside them, and open your phone (N) if you want to look busy. Some of them know useful things.',
    touch:
      'Those two are talking. Stay near enough to hear them, but not beside them. Open your phone if you want to look busy. Some of them know useful things.',
    when: (s) => s.chatting && s.mission !== 'words' && !s.exposed,
    done: (s) => s.heard,
  },
  {
    id: 'sketch',
    text: 'There is a sketch of you on the lamp posts. J shows it, and how much you look like it. Change your hair, put on a hat or other clothes, or press E to take a sketch down.',
    touch:
      'There is a sketch of you on the lamp posts. Your notebook shows how much you look like it. Change your hair, put on a hat or other clothes, or tap Interact to take one down.',
    when: (s) => s.sketched && !s.exposed,
    done: (s) => !!s.unlike,
  },
  {
    id: 'games',
    text: 'People play here: races, basketball, fishing, arcade machines. E begins. Nothing looks more human than losing at something. Games on your phone (N) shows where.',
    touch:
      'People play here: races, basketball, fishing, arcade machines. Interact begins. Nothing looks more human than losing at something. Games on your phone shows where.',
    when: (s) => s.fun,
    done: (s) => s.played,
  },
  {
    id: 'radio',
    text: 'Cars have a radio. R looks for the next station. Humans are said to nod to it, a little late.',
    touch:
      'Cars have a radio. The Radio button looks for the next station. Humans are said to nod to it, a little late.',
    when: (s) => s.cruise,
    done: (s) => s.tuned,
  },
  {
    id: 'taxi',
    text: 'A free taxi. Look at it and press E to raise your hand, get in, and say where you want to go. Trams and buses take you along too.',
    touch:
      'A free taxi. Look at it and tap Interact to raise your hand, get in, and say where to. Trams and buses take you along too.',
    when: (s) => s.cab,
    done: (s) => s.rode,
  },
  {
    id: 'site',
    text: 'A building site. The gate is open, and the stairs go up as far as the house does. While they work, only somebody in a hi-vis vest belongs in there.',
    when: (s) => s.site,
    done: (s) => s.climbed,
  },
  {
    id: 'fest',
    text: 'Something is on today. You can buy at the stalls, run along from under the arch, or stand in the crowd, where nobody looks at you. The phone (N) shows what comes next.',
    touch:
      'Something is on today. Buy at the stalls, run along from under the arch, or stand in the crowd, where nobody looks at you. The phone shows what comes next.',
    when: (s) => s.fest,
    done: (s) => s.festive,
  },
  {
    id: 'snow',
    text: 'Snow. Streets are slippery now: brake early. Look down at the snow and press E to make a snowball, then click to throw it.',
    touch:
      'Snow. Streets are slippery now: brake early. Look down at the snow and tap the hint to make a snowball, then throw it.',
    when: (s) => s.snow,
    done: (s) => s.snowball,
  },
  {
    id: 'breath',
    text: 'Out of breath. Walk for a moment. A meal gives you more, and a gym a lot more: press E at a table or a machine.',
    touch:
      'Out of breath. Walk for a moment. A meal gives you more, and a gym a lot more: tap Interact at a table or a machine.',
    when: (s) => s.winded,
    done: (s) => s.cared,
  },
  {
    id: 'flat',
    text: 'Press L to furnish your flat. Then invite somebody on the Home page of your phone (N) and hear what they think.',
    touch: 'Furnish your flat on the Home page of your phone. Then invite somebody there and hear what they think.',
    when: (s) => s.home,
    done: (s) => s.bought,
  },
  {
    id: 'fuel',
    text: 'Low on petrol. Stations are marked F on the map: stop beside a pump and press F to fill up.',
    touch: 'Low on petrol. Stations are marked F on the map: stop beside a pump and use Horn to fill up.',
    when: (s) => s.thirsty,
    done: (s) => s.filled,
  },
  {
    id: 'garage',
    text: 'This car has met enough walls. Stop beside a garage and press F: they repair, paint and tune it, and look after cars you want to keep.',
    touch:
      'This car has met enough walls. Stop beside a garage and use Horn: they repair, paint and tune it, and look after cars you want to keep.',
    when: (s) => s.wreck,
    done: (s) => s.shop,
  },
  {
    id: 'plan',
    text: 'A bank. Anybody can walk in. If you want more than that, press N and open Plans: look the bank over, choose a way in, and take two people along.',
    touch:
      'A bank. Anybody can walk in. If you want more than that, open Plans on your phone: look the bank over, choose a way in, and take two people along.',
    when: (s) => s.bank,
    done: (s) => s.planned,
  },
  {
    id: 'scene',
    text: 'Something is going on in the street: the purple mark on the map. Walk up to them and press E. You can help, or say something that one of them would say.',
    touch:
      'Something is going on in the street: the purple mark on the map. Walk up to them and tap Interact. You can help, or say something that one of them would say.',
    when: (s) => s.scene,
    done: (s) => s.scenes,
  },
  {
    id: 'phone',
    text: 'You have a phone. Press N. On Blink the residents post what they have seen, also of you, and the map finds the way to any place you click.',
    touch:
      'You have a phone: the button at the top. On Blink the residents post what they have seen, also of you, and the map finds the way to any place you tap.',
    when: (s) => s.friends > 1,
    done: (s) => s.phone,
  },
  {
    id: 'friends',
    text: 'They have names, homes and jobs, and they remember you. J shows whom you know. Friends look the other way. Somebody you hurt will tell their family.',
    touch:
      'They have names, homes and jobs, and they remember you. Your notebook shows whom you know. Friends look the other way. Somebody you hurt will tell their family.',
    when: (s) => s.friends > 2 && s.mission !== 'words' && !s.exposed,
    done: (s) => false,
  },
  {
    id: 'deliver',
    text: 'A board beside a bakery, warehouse or factory: press E there to drive a van to the shops that have run low. They will like you for it.',
    touch:
      'A board beside a bakery, warehouse or factory: tap Interact there to drive a van to the shops that have run low. They will like you for it.',
    when: (s) => s.board && !s.exposed && s.mission !== 'words',
    done: (s) => false,
  },
  {
    id: 'fire',
    text: 'A fire. Walk up to a hydrant on the pavement and press E to take the hose, then hold the mouse button and aim at the flames. If somebody is still inside, go in and lead them out.',
    touch:
      'A fire. Tap Interact at a hydrant on the pavement to take the hose, then hold the button and aim at the flames. If somebody is still inside, go in and lead them out.',
    when: (s) => s.fire && !s.exposed,
    done: (s) => s.hose,
  },
  {
    id: 'paper',
    text: "The news stand has today's paper. Press E to read it. If something big happened in the city, it is in there. If you did it, so are you.",
    touch:
      "The news stand has today's paper. Tap Interact to read it. If something big happened in the city, it is in there. If you did it, so are you.",
    when: (s) => s.stand && s.mission !== 'words' && !s.exposed,
    done: (s) => s.read,
  },
  {
    id: 'favour',
    text: 'You said yes to a favour. The marker leads to the person or the shop, and J has the details. Do it in time, and they will not forget it.',
    touch:
      'You said yes to a favour. The marker leads to the person or the shop, and your notebook has the details. Do it in time, and they will not forget it.',
    when: (s) => s.favour,
    done: (s) => s.favours > 0,
  },
  {
    id: 'squad',
    text: 'Your soldiers do what you say. Z: follow me. X: hold here. V: attack what is in the middle of the view. Walk with them in the open, and everybody knows.',
    touch:
      'Your soldiers do what you say: use the three buttons under their names. Walk with them in the open, and everybody knows.',
    when: (s) => s.squad,
    done: (s) => s.squad === false,
  },
  {
    id: 'wounded',
    text: 'A soldier is down, not dead. Stand beside them and press E before the time runs out, or a warden takes them to prison.',
    touch:
      'A soldier is down, not dead. Stand beside them and tap Interact before the time runs out, or a warden takes them to prison.',
    when: (s) => s.wounded,
    done: (s) => s.wounded === false,
  },
  {
    id: 'command',
    text: 'You have more than one squad now. B: choose which one listens. M: see the city from above and send squads with a click, while time crawls.',
    touch:
      'You have more than one squad now. Tap a name to choose which one listens. Command view shows the city from above: tap to send them.',
    when: (s) => s.teams > 1,
    done: (s) => s.commanding,
  },
  {
    id: 'signal',
    text: 'You are at war. The panel on the left shows the five places and who holds them. Send squads from there, or go yourself. The reserve replaces whoever falls.',
    touch:
      'You are at war. The panel on the left shows the five places and who holds them. Tap to send squads there, or go yourself.',
    when: (s) => s.war,
    done: (s) => s.taken > 0,
    urgent: true,
  },
  {
    id: 'guards',
    text: 'They come back for what you hold. Go there, send a squad, or leave two troopers on guard. If it goes badly, call a retreat before nobody is left.',
    touch:
      'They come back for what you hold. Go there, send a squad, or leave two troopers on guard. If it goes badly, call a retreat before nobody is left.',
    when: (s) => s.attacked,
    done: (s) => s.guarded > 0,
    urgent: true,
  },
  {
    id: 'vault',
    text: 'You need not walk round that. Go at it and press Space to get over. While you run, low walls need no key at all.',
    touch:
      'You need not walk round that. Go at it and tap Jump to get over. While you run, low walls need no tap at all.',
    when: (s) => s.wall,
    done: (s) => s.vaulted,
  },
  {
    id: 'suit',
    text: 'You own a suit of armour. Under open sky, I calls it down and E climbs in. Do that where nobody sees you.',
    touch:
      'You own a suit of armour. Under open sky, call it from the pause menu, and tap Interact to climb in. Do that where nobody sees you.',
    when: (s) => s.sky,
    done: (s) => s.plated,
  },
  {
    id: 'ship',
    text: 'That ship is yours. Press E to beam up. Later, K calls it to you wherever there is open sky.',
    touch: 'That ship is yours. Tap Interact to beam up. Later you can call it from the pause menu.',
    when: (s) => s.ship,
    done: (s) => s.flying,
  },
  {
    id: 'giant',
    text: 'That is Upper Management. When he stands still, walk up to one of his feet and press E. W climbs. Hold Space when he feels you.',
    touch:
      'That is Upper Management. When he stands still, walk up to one of his feet and tap Interact. Hold Jump when he feels you.',
    when: (s) => s.giant,
    done: (s) => s.aboard,
  },
  {
    id: 'govern',
    text: 'The city is yours. The mayor’s desk in City Hall is where you sign decrees. Keep the unrest low.',
    touch: 'The city is yours. The mayor’s desk in City Hall is where you sign decrees. Keep the unrest low.',
    when: (s) => s.won,
    done: (s) => s.signed > 0,
  },
];
// What to teach now: danger first, then in order.
export const pick = (taught, s) => LESSONS.find((l) => !taught.includes(l.id) && l.when(s) && !l.done(s)) || null;
// How much easier the first missions are. rate: of suspicion gained; squad: wardens in a chase; wave: seconds between more; hide: seconds out of sight to lose them; armed: whether they shoot and come by car.
const START = [
    { rate: 0.45, squad: 2, wave: 45, hide: 4, armed: false },
    { rate: 0.55, squad: 2, wave: 40, hide: 5, armed: false },
    { rate: 0.65, squad: 3, wave: 32, hide: 6, armed: false },
    { rate: 0.8, squad: 3, wave: 26, hide: 7, armed: true },
    { rate: 0.9, squad: 4, wave: 22, hide: 7, armed: true },
  ],
  FULL = { rate: 1, squad: 5, wave: 18, hide: 8, armed: true };
export const ease = (mission) => START[mission] || FULL;
export const SHOWN = 14,
  READ = 5,
  PAUSE = 2.5; // seconds a lesson stays at most, before it counts as read, and between two
export class Lessons {
  // taught: the list in the story save. show(text or null).
  constructor(taught, show) {
    this.taught = taught;
    this.show = show;
    this.now = null;
    this.t = 0;
    this.rest = 1;
  }
  update(dt, s) {
    const l = this.now;
    this.t += dt;
    if (l) {
      const danger = !l.urgent && s.exposed;
      if (!l.done(s) && this.t < SHOWN && !danger) return false;
      this.now = null;
      this.rest = danger ? 0 : PAUSE;
      this.show(null);
      if (l.done(s) || this.t >= READ) {
        this.taught.push(l.id);
        return true;
      }
      return false;
    }
    const n = pick(this.taught, s);
    if (((this.rest -= dt) > 0 && !n?.urgent) || !n) return false;
    this.now = n;
    this.t = 0;
    this.show(n);
    return false;
  }
}

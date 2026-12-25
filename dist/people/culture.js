// Who the residents are and what the story asks of the player. Data only: no rendering, no DOM.
const p = (a) => a[Math.floor(Math.random() * a.length)];
const A = 'Zib,Orr,Quel,Vash,Mux,Thal,Yrr,Glim,Oola,Skree,Bex,Nurr,Ploo,Xan,Irr,Dov,Ummi,Kesh,Wub,Fenn'.split(','),
  B = 'a,ix,o,ul,ee,on,ith,u,ax,el'.split(','),
  C = 'Vorn,Quill,Ooze,Tarn,Blip,Morrow,Szek,Pell,Gloam,Rusk,Threx,Ombo,Lune,Karr,Dweel,Snid'.split(','),
  D = 'ax,ob,ian,wick,oo,ette,is,um,by,or'.split(',');
// r: a source of numbers, so that the same resident always has the same name.
const q = (a, r) => a[Math.floor(r() * a.length)];
export const firstName = (r = Math.random) => q(A, r) + q(B, r),
  lastName = (r = Math.random) => q(C, r) + q(D, r);
export const alienName = (r = Math.random) => firstName(r) + ' ' + lastName(r);
export const SKIN = [0x4fb3a5, 0x7fa957, 0x8d76cc, 0xd6796b, 0x5b88c6, 0xc8a04c, 0x9db0ae, 0xb8629c, 0x5fae7c],
  ACCENT = [0x1f5e66, 0x3f6b2a, 0x4d3a91, 0x96382f, 0xe0b14a, 0x283d74, 0xd86a9a, 0x2b2f38],
  EYE = [0xffd24a, 0x9dff6a, 0x6ae8ff, 0xff8a5a, 0xe8a0ff, 0xffffff];
export const LINES = {
  Mayor: [
    'Ah! A citizen. With, I notice, exactly the usual number of fingers. Splendid.',
    'I have prepared a smile for visitors. This is it. Is it large enough?',
    'You walk so convincingly. I mean: you walk. As we all do.',
    'They tell me a human was seen. I said: how wonderful. I mean dreadful. I have it written down somewhere.',
    'I cut a ribbon every morning. Afterwards somebody puts it back together. That is called government.',
    'If anybody ever did come home, they would be offered a chair. I had two put here. Just in case.',
    'This key opens the city. We never found the door.',
    'You may ask me anything. I shall answer something else. It is the custom of the office.',
  ],
  podium: [
    'Shh. I am being the mayor.',
    'One moment, citizen. There is a next page.',
    'Not now. They are looking at me with all of their eyes.',
  ],
  listen: [
    'Shh! The mayor is doing the words.',
    'I come every noon. I have not understood one yet. Wonderful.',
    'Is it nearly the hand noise?',
    'I stood in the front once. The mayor looked at me. I had to lie down.',
  ],
  clap: [
    'Clap! Clap! Am I hitting them correctly?',
    'You strike yourself until the other one is happy.',
    'Nobody wants to be the first to stop.',
  ],
  cheer: ['Hooray! That is the word. Hooray!'],
  'Information clerk': [
    'Welcome to City Hall. The queue starts there. It also ends there.',
    'You need form nine. Form nine is requested with form nine.',
    'The mayor is in. The mayor is always in. We have not found out where else a mayor goes.',
  ],
  'Permit clerk': [
    'Is this about a dog, a fence, or a feeling?',
    'Stamped! I do not know what it does, but it is stamped.',
    'We are now serving seven and three quarters.',
    'You have filled this in with a pen. How traditional.',
  ],
  'Council member': [
    'I move that we move. Seconded? I believe one says seconded.',
    'Tuesdays: for, or against? I have prepared a face for both.',
    'We voted on the moon. It stays.',
    'Order! Order! No, I do not want anything to eat.',
  ],
  'Civil servant': [
    'I put this paper there, and she puts it back here. We are very busy.',
    'My report says that everything is normal. It is forty pages long.',
    'Somebody waved with the wrong hand. I have written it down.',
  ],
  Archivist: [
    'You should not be in here. Nobody has ever wanted to be.',
    'Everything they left behind is in here. Mostly receipts.',
    'This is how they said goodbye: "see you later". We filed it under appointments.',
  ],
  general: [
    'Discipline! What does it mean? I have asked everybody.',
    'At noon we attack. Nobody. It is a rehearsal.',
    'A human once told me war is cold. So we have put in heating.',
    'You there! Carry on! I say that to everybody.',
  ],
  ruled: [
    'You are the new council? You are very short for a council.',
    'We obey. We obeyed the others better, but we obey.',
    'Somebody has taken down the good flag. I am not crying, it is my other water.',
    'Long live the council! The old one. Do not write that down.',
    'I have been told I am free now. Where do I queue for it?',
    'They were kind to us. They gave us hats.',
    'Is it true that you have weekends? What do you do to them?',
  ],
  yields: [
    'I have been captured. It is very well organised.',
    'Will there be soup? I invented the soup.',
    'You fought well. You also parked badly.',
    'I would like my megaphone back, for emotional reasons.',
  ],
  campWarden: [
    'Halt! Who goes there? Please say friend.',
    'We march until somebody says stop. Nobody has been told who.',
    'I have polished my boots twice. One more and they are gone.',
    'In the films somebody always shouts. So we take turns.',
    'The tanks have names. The soldiers have numbers. The tanks cost more.',
  ],
  prisonWarden: [
    'Visiting hours are over. They have not begun.',
    'We count them every morning. It is the best part of the day.',
    'I practise my stern face in the spoon.',
    'Nobody has ever escaped. Until recently nobody was here.',
  ],
  Registrar: [
    'Name, reason for regret, and shoe size, please.',
    'No visitors. You may visit the plant.',
    'A transfer needs a stamp. The stamp needs a form. I have the form. Not for you.',
  ],
  hallWarden: [
    'Records are closed to the public. The public is you.',
    'Civic business only. Have you any? One can catch it at the counter.',
    'Please admire the statue from the front.',
  ],
  cycle: [
    'I have gone round this block four hundred times. It is still here!',
    'You ring the bell at birds. Then the bird knows.',
    'The bread is for the basket. I do not know what the basket is for.',
    'Two wheels! With more it would be too easy.',
  ],
  fell: [
    'That building fell down by itself. They do that when they are tired.',
    'Did you hear a noise? Nobody heard a noise. We agreed on it.',
    'There used to be a wall there. It has gone for lunch.',
    'It is meant to look like that. It is called a ruin. Humans paid to see them.',
  ],
  mended: [
    'Look, the wall is back! It never left. I never said it left.',
    'Everything here is exactly as old as it was yesterday.',
    'The Housekeepers came. Nobody came. How tidy it is!',
  ],
  'Site guard': [
    'Nothing to see. That is why I am standing in front of it.',
    'The building is resting. Move along quietly.',
    'Please do not look at the hole. It is shy.',
  ],
  'Repair crew': [
    'It fell down by itself. Buildings do that. Write that down.',
    'Please stand back. The wall remembers where it goes.',
    'They will want it exactly as it was. They always liked this one.',
  ],
  Foreman: [
    'The hammer does nothing. It is for realism.',
    'Every day something explodes. We do not ask. We sweep.',
    'Lunch is at noon. We sit on a beam and look down. It is tradition.',
  ],
  Barista: [
    'One hot bean water. You hold it. You do not have to drink it.',
    'I drew a leaf in the foam. I have never seen a leaf do this.',
  ],
  Gunsmith: [
    'This one is for ducks. This one is for very large ducks.',
    'Humans keep these beside the bed. For comfort.',
    'No, it does not need batteries. I checked.',
  ],
  'Aquarium guide': [
    'They live in water and never complain. We find them very relatable.',
    'This one has eight arms and three hearts. Everybody here is very proud of it.',
    'Please do not tap the glass. Last week something tapped back.',
  ],
  Baker: ['The bread screams a little when it is ready. That is normal, yes?'],
  Chef: ['The recipe says "season to taste". Whose taste? It does not say!'],
  Nurse: ['Nobody here is sick. We practise the caring part.'],
  'Ward nurse': ['He is pretending very well today.'],
  Doctor: ['Two hearts, both ticking. Wait. Which of us is the patient?'],
  'Police officer': [
    'Seen anything... two-eyed? Move along.',
    'We are looking for an outsider. Tall. Possibly three arms.',
  ],
  'Desk sergeant': ['Reporting an impostor? Take a form. Take nine.'],
  Teacher: ['Today: how to queue. Tomorrow: how to complain about it.'],
  Student: ['Why did humans have only two knees?', 'I got top marks in Sighing.'],
  Librarian: ['Every book is here. Nearly every book.'],
  Mechanic: ['I take it apart. I put it back. It goes. Nobody knows why.'],
  Florist: ['You give the dying plant to show love. Beautiful, really.'],
  Cashier: ['Do you have a loyalty card? I do not know what it does either.'],
  Singer: ['This one is called "Traffic, My Traffic".'],
  Busker: ['They throw metal circles at me. I think it is praise.'],
  Analyst: ['The line goes up. We clap. I have asked why.'],
  Engineer: ['I turned it off and on. It thanked me.'],
  Designer: ['More corners? Fewer corners? They never tell you.'],
  Barber: ['You have no hair. Neither do I. Sit, sit.'],
  'Fire captain': ['We have never had a fire. We are SO ready.'],
  Patient: ['I am playing "broken ankle". I do not have ankles.'],
  'Street food vendor': ['Meat tube? It is mostly tube.'],
  'Museum guard': ['Please do not touch the humans. They are only models.'],
  Receptionist: ['Welcome! Please wait. That is what the chairs are for.'],
  Warden: ['Hold still. Let me count your fingers.'],
  patrol: [
    'Good day. You have the usual number of arms, I hope.',
    'We are looking for a human. They are said to be mostly elbows.',
    'The car has a siren. I am allowed to use it twice a week.',
    'Move along. Or stand still. Both are normal.',
  ],
  bankWarden: ['The bank is safe. I counted it twice.', 'Please do not admire the vault.', 'Move along. Politely.'],
  cook: ['Hotter, or longer? The square machine only says "BEEP".'],
  tv: ['The tiny people in the box are sad again.'],
  sleep: ['...zzorp...'],
  read: ['The butler did it. What is a butler?'],
  eat: ['You put it in the face. Repeatedly. All day!'],
  drink: ['I have been holding this cup for an hour. I feel great.'],
  dance: ['Move the lower half! No, the other lower half!'],
  run: ['It goes nowhere! I run and it goes nowhere!'],
  yoga: ['I am a dog facing down. Do not tell my dog.'],
  walkDog: ['We were told every family needs one. It has six legs. Is that all of them?'],
  wait: ['The bus is late. We made it late on purpose. Very authentic.'],
  home: ['Oh! A visitor. Do we... offer a biscuit?', 'Shoes off. All of them.'],
  rain: ['Water, from ABOVE. And they called this place home!'],
  night: ['The one moon looks lonely, do you not think?'],
  flee: ['What IS that?!', 'It is not one of us!'],
  any: [
    'Nice weather we have agreed on.',
    'I live in the brick one. It is full of rooms.',
    'I have a neighbour now. We wave. It is thrilling.',
    'Your face is very still today.',
    'They say the first people here had only ten fingers.',
  ],
};
// Local customs: overhear the hint first, then be asked. The first option is always the right one (shuffled on screen).
export const CUSTOMS = [
  {
    id: 'suns',
    hint: 'When they say "two suns to you", you say "and one shadow". My podmother was strict about it.',
    note: 'Greeting: "Two suns to you" is answered "And one shadow to you".',
    ask: 'Two suns to you, friend.',
    options: ['And one shadow to you.', 'Good morning!', 'Which two?'],
  },
  {
    id: 'spoon',
    hint: 'Never take the left spoon. The left spoon is for the Quiet One.',
    note: 'The left spoon belongs to the Quiet One. Always take the right.',
    ask: 'Which spoon would you like?',
    options: ['The right one, naturally.', 'The left one, please.', 'I brought a fork.'],
  },
  {
    id: 'tuesday',
    hint: 'We skip Tuesday, of course. If somebody asks about it: "What Tuesday?"',
    note: 'Tuesday does not exist. Deny it.',
    ask: 'Any plans for Tuesday?',
    options: ['What Tuesday?', 'Working, sadly.', 'Just laundry.'],
  },
  {
    id: 'smile',
    hint: 'Four seconds of smiling. Any longer and they think you are hungry.',
    note: 'A polite smile lasts four seconds, no more.',
    ask: 'How long do you smile for a photograph?',
    options: ['Four seconds.', 'Until it is taken.', 'I never smile.'],
  },
  {
    id: 'birds',
    hint: 'Thank the birds when you see them. They report upward.',
    note: 'Birds must be thanked. They report upward.',
    ask: 'Did you see the birds today?',
    options: ['Yes. I thanked them.', 'No, I was busy.', 'I fed them bread.'],
  },
  {
    id: 'rain',
    hint: 'If someone mentions rain, tell them you are sorry for their loss.',
    note: 'Rain is a bereavement. Offer condolences.',
    ask: 'They say it may rain.',
    options: ['I am sorry for your loss.', 'I have an umbrella.', 'Good for the garden.'],
  },
  {
    id: 'lift',
    hint: 'In a lift, everybody hums. Silence in a lift is a threat.',
    note: 'Hum in lifts. Silence is a threat.',
    ask: 'What do you do in a lift?',
    options: ['Hum, like anyone.', 'Stand quietly.', 'Take the stairs.'],
  },
  {
    id: 'humans',
    hint: 'Humans? Only in stories. Say anything else and people start counting your fingers.',
    note: 'Officially, humans exist only in stories.',
    ask: 'Do you believe in humans?',
    options: ['Only in stories.', 'Of course. I met one.', 'What is a human?'],
  },
];
// kind: talk | observe | learn | mimic | check | intel (needs use) | choice | applaud | errand (steps at City Hall, in its own metres; 'mayor' is wherever the mayor is).
// The story save remembers the id, so missions can be added anywhere; never change or reuse one.
export const MISSIONS = [
  {
    id: 'words',
    title: 'First words',
    kind: 'talk',
    n: 2,
    brief:
      'Your disguise is on. The city looks like home, but nobody in it is human. Talk to two residents and see whether the mask holds.',
    done: 'They looked right at you and saw one of their own.',
  },
  {
    id: 'watching',
    title: 'People watching',
    kind: 'observe',
    n: 3,
    brief:
      'Hold your gaze on residents from a few steps away and note what they do. Record three different behaviours.',
    done: 'They cook. They commute. They wait for buses. They are copying us.',
  },
  {
    id: 'manners',
    title: 'Local manners',
    kind: 'learn',
    n: 2,
    brief: 'They have customs of their own. Keep talking until you have picked up two. Your notebook remembers them.',
    done: 'Now you know what to say when they test you. They will test you.',
  },
  {
    id: 'mimic',
    title: 'Do as they do',
    kind: 'mimic',
    n: 8,
    brief: 'Stand near a busy resident and hold Q to copy them for eight seconds. Mimicry also calms suspicion.',
    done: 'For eight seconds you were an alien pretending to be a human.',
  },
  {
    id: 'shelf',
    title: 'The missing shelf',
    kind: 'intel',
    use: 'library',
    brief: 'If they are copying us, they learned it somewhere. Search the library. Do not be seen searching.',
    done: 'The human history shelf ends in the middle of a sentence: "And then, one by one, they went out, leaving the lights on, and".',
  },
  {
    id: 'payroll',
    title: 'Payroll',
    kind: 'intel',
    use: 'office',
    brief: 'Somebody keeps this city running. Search the office files.',
    done: 'Every salary slip reads the same. Job: PRACTICE. Paid by: THE HOUSEKEEPERS.',
  },
  {
    id: 'permit',
    title: 'Permit to exist',
    kind: 'errand',
    brief:
      'The slips say PRACTICE, but nobody may practise without a permit. City Hall opposite the plaza hands them out, from eight to six. Take a number.',
    done: 'You now hold a permit. It says: "The bearer exists. Please act accordingly."',
    steps: [
      {
        goal: 'Take a number in City Hall',
        at: [2.7, -7.1],
        hint: 'Take a number',
        who: 'Ticket machine',
        line: '"You are number 4,000,000,017. Now serving: 12." Nobody in the queue seems worried.',
      },
      {
        goal: 'Ask at the first permit counter',
        at: [12.4, -7.1],
        hint: 'Ask for a permit',
        who: 'Permit clerk',
        line: 'A permit to exist? Certainly. Do you have a permit to ask? No? Next counter, please. You are doing very well.',
      },
      {
        goal: 'Ask at the third permit counter',
        at: [12.4, -0.9],
        hint: 'Ask again',
        who: 'Permit clerk',
        line: 'Name? Lovely. Reason for existing? I shall put "habit". It only needs the mayor now. The mayor signs everything. Even the napkins.',
      },
      {
        goal: 'Have the mayor sign it',
        at: 'mayor',
        hint: 'Ask for a signature',
        line: 'Existing, are we? How brave. Most of my citizens have to be told. There. I signed it twice, in case one of them is not looking.',
      },
    ],
  },
  {
    id: 'speech',
    title: 'The hand noise',
    kind: 'applaud',
    n: 2,
    brief:
      'Everybody who is anybody claps for the mayor. Go to City Hall during the day; they will gather for you. Stand in the crowd and hold Q whenever the clapping starts.',
    done: 'You clapped like one of them: slightly late, and with great feeling. The mayor looked at you and nodded.',
  },
  {
    id: 'smalltalk',
    title: 'Small talk',
    kind: 'check',
    n: 3,
    brief: 'Rumours of an outsider are spreading and residents are asking questions. Pass three custom checks.',
    done: 'Three passes. One of them told you that you seem "very authentic".',
  },
  {
    id: 'bedside',
    title: 'Bedside manner',
    kind: 'intel',
    use: 'hospital',
    brief: 'A hospital with no sick people. Find the patient files.',
    done: 'Not one illness. The files are lessons: how to hold a hand, how to say it will be all right. Final page: "For when they return."',
  },
  {
    id: 'poster',
    title: 'The wanted poster',
    kind: 'intel',
    use: 'police',
    brief: 'The wardens hunt an outsider. Search the police station and find out what they know.',
    done: 'Their sketch of a human has three arms and a tail. And the order does not say arrest. It says: "Do not frighten it."',
  },
  {
    id: 'truck',
    title: 'The night shift',
    kind: 'ride',
    n: 250,
    brief:
      'Whatever breaks here is whole again an hour later. Damage something, wait for the Housekeepers, and leave with them: hide in the back of their truck.',
    done: 'The truck drove round the block, stopped, and waited. There is no depot, and no bed. In the back hangs a photograph of a street, cut from a magazine: "Keep it like this".',
  },
  {
    id: 'room',
    title: 'The empty room',
    kind: 'intel',
    use: 'museum',
    brief: 'One exhibit is closed to the public. Find out what is inside.',
    done: 'An empty living room. A warm lamp. A note: "We kept your cities running so there would be somebody home when you came back."',
  },
  {
    id: 'form',
    title: 'Form one',
    kind: 'errand',
    brief:
      'The mayor has been kind to you, and never once asked why you are here. There is a records room behind the permit office. Find out what City Hall knows about you. The archivists go home at six, and the guard looks the other way.',
    done: 'On the way out the clerk hands you a cup of tea. Nobody has ever made one here before. It is perfect.',
    steps: [
      {
        goal: 'Search the records room in City Hall',
        at: [12.5, 11.1],
        search: true,
        who: 'Form 1',
        line: '"For use when a human returns. Do not run. Do not cheer. Offer a chair. Say nothing until they are ready." It is dated before the city was finished. Your permit is stapled to it.',
      },
      {
        goal: 'Ask the mayor about it',
        at: 'mayor',
        hint: 'Ask about form 1',
        line: "I have no idea what you mean, citizen. None. But suppose somebody did come home: I should hope they found the lights on. That second chair in my office has never been anybody's. Do sit down some time.",
      },
    ],
  },
  {
    id: 'signal',
    title: 'The signal',
    kind: 'choice',
    brief:
      'You carry a transmitter tuned to the last human ships. The Housekeepers have waited a long time. Decide what the ships will hear.',
    done: '',
    choices: [
      {
        id: 'home',
        text: 'Transmit: "The lights are on. Come home."',
        end: 'Somewhere far off, engines turn around. In the café below, a barista practises saying "welcome back".',
      },
      {
        id: 'secret',
        text: 'Transmit nothing. Keep their secret, and yours.',
        end: 'You switch it off. Tomorrow you will queue for hot bean water with everyone else. It feels a lot like home.',
      },
    ],
  },
];
// After the story, assignments continue without end. The same number always gives the same assignment.
export function missionAt(i) {
  if (i < MISSIONS.length) return MISSIONS[i];
  const k = i - MISSIONS.length,
    u = ['bank', 'school', 'theatre', 'factory', 'hotel', 'bookshop', 'gym', 'restaurant'][(k * 3) % 8],
    n = 3 + (k % 3);
  return [
    {
      title: 'Loose papers',
      kind: 'intel',
      use: u,
      brief: 'The Housekeepers leave notes everywhere. Search another building for one.',
      done: 'Another page: a drawing of a human, waving. They got the arms right this time.',
    },
    {
      title: 'Field work',
      kind: 'observe',
      n,
      brief: 'Record a fresh set of different behaviours.',
      done: 'The notebook grows.',
    },
    {
      title: 'Good company',
      kind: 'check',
      n,
      brief: 'Stay sharp. Pass more custom checks.',
      done: 'You barely had to think about it.',
    },
  ][k % 3];
}
// Which mission a story save is at. Saves from before missions had an id only know a number in the list of that time.
const FIRST = [
  'words',
  'watching',
  'manners',
  'mimic',
  'shelf',
  'payroll',
  'smalltalk',
  'bedside',
  'poster',
  'room',
  'signal',
];
export function resume(number, at) {
  at ||= number < FIRST.length ? FIRST[number] : '+' + (number - FIRST.length);
  if (at[0] === '+') return MISSIONS.length + Number(at.slice(1));
  return Math.max(
    0,
    MISSIONS.findIndex((m) => m.id === at),
  );
}
// What to remember: the id, or '+n' for the n-th assignment after the story.
export const bookmark = (i) => (i < MISSIONS.length ? MISSIONS[i].id : '+' + (i - MISSIONS.length));

// What the running game shares: values that change, and its systems. Whatever more than one module changes, or game.js makes
// once the page has loaded, stands here. A value that only one module changes stays in that module and is exported from there.
// Sealed: a new name has to be added here first.
export const state = Object.seal({
  // ---------- The game ----------
  worldSeed: 79091,
  started: false,
  paused: false,
  quality: 'auto',
  spare: 2, // what a slow machine may still give up: reflections, then blades of grass
  saveTimer: 0,

  // ---------- The clock and the weather ----------
  hour: 15.2,
  raining: false,
  wetness: 0, // of the streets, 0 to 1
  lastLight: '', // the light the shadows were last drawn for
  shining: [], // the lights that are drawn tonight

  // ---------- The player ----------
  tool: null,
  fly: false,
  vehicle: null, // the car they drive
  parkedVehicle: null, // the car they left standing
  totalDriven: 0,
  indoors: 0, // how far they are inside, 0 to 1
  upHill: 1, // and in the embassy's grounds
  deep: 0, // how far down in the subway, 0 to 1
  dug: 0, // and in the road tunnel
  drag: null, // the pointer that looks around without pointer lock
  dragged: false,
  wheeled: 0, // when the mouse wheel last changed the tool

  // ---------- The city around them ----------
  currentChunk: null,
  lastCenter: '', // the block the city was last loaded around; '' loads it again
  storedDamage: 0,
  roomClock: 0,
  // The day the city stands at: buildings follow from it. null: as it was in the beginning, always so with #dev until dev.city(day).
  cityNow: null,
  cityWait: 0,
  cityHurry: false,

  // ---------- Read from the save, until the system it belongs to has been made ----------
  savedCharges: null,
  savedVaults: null,
  savedWeather: null,
  savedGround: null,
  oldStores: false, // saved before there were weapons stores
  oldTanks: false, // and before there were aquariums

  // ---------- Systems, made by game.js ----------
  // The sky and the city
  storm: null,
  air: null,
  forecast: null,
  winter: null,
  bareLeaves: null,
  // What is seen beyond the loaded blocks. Not where the city itself is hidden, or bent.
  skyline: null,
  neon: null,
  pigeons: null,
  estate: null,
  valley: null,
  subway: null,
  basement: null,
  freeway: null,
  // Residents
  life: null,
  town: null,
  address: null,
  favours: null,
  happen: null, // street scenes
  crew: null,
  relief: null,
  // Vehicles
  physics: null,
  bodywork: null,
  driving: null,
  rides: null,
  transit: null,
  bikes: null,
  garage: null,
  // What the player can do
  weapons: null,
  toss: null,
  heist: null,
  caper: null,
  store: null,
  business: null,
  jobs: null,
  hide: null,
  climb: null,
  vault: null,
  nerves: null,
  firstAid: null,
  outside: null,
  wardrobe: null,
  titan: null, // the suit of armour
  sports: null,
  // The story
  cover: null,
  pursuit: null,
  fire: null,
  fest: null,
  fold: null,
  giant: null,
  // The invasion
  war: null,
  base: null,
  shield: null,
  squad: null,
  capture: null,
  battle: null,
  elite: null,
  turrets: null,
  reign: null,
  leaders: null,
  command: null,
  flight: null,
  // Interface and sound
  hud: null,
  title: null,
  guide: null,
  labels: null,
  photos: null,
  paper: null,
  pocket: null, // the phone
  radio: null,
  ears: null, // where sounds are (acoustics.js)
});

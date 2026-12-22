// Weapons stores: what they sell, for how much, and the panel at the counter.
// GOODS and refusal() are pure and tested in tests/. Store connects them to the running game through E, the engine helpers from game.js.
import { MAX_ROUNDS, MAX_ROCKETS } from './weapons.js';
import { dollars } from './heist.js';

// needs: the gun this is for. give(): hands it over. full(): whether the player can carry no more. arms: Arsenal, supply: Supply.
export const GOODS = [
    { id: 'mg', name: 'Machine gun', text: 'Fires for as long as you hold the button. Comes with 200 rounds.', price: 6000, once: a => a.mg, give(a) { a.mg = true; a.rounds = 200 } },
    { id: 'rounds', name: '100 rounds', text: 'For the machine gun.', price: 500, needs: 'mg', full: a => a.rounds + 100 > MAX_ROUNDS, give(a) { a.rounds += 100 } },
    { id: 'bazooka', name: 'Bazooka', text: 'One rocket at a time. Blows a hole in anything. Comes with 3 rockets.', price: 15000, once: a => a.bazooka, give(a) { a.bazooka = true; a.rockets = 3 } },
    { id: 'rockets', name: 'Rocket', text: 'For the bazooka.', price: 1200, needs: 'bazooka', full: a => a.rockets >= MAX_ROCKETS, give(a) { a.rockets++ } },
    { id: 'charge', name: 'Explosive charge', text: 'The same kind you restock for free at the embassy.', price: 400, full: (a, s) => s.full, give(a, s) { s.left++ } }
];
// Why something cannot be bought, in the words shown on its button, or null if it can.
export function refusal(g, arms, supply, cash) {
    if (g.once?.(arms)) return 'Owned'; if (g.needs && !arms[g.needs]) return 'Needs the ' + GOODS.find(q => q.id === g.needs).name.toLowerCase(); if (g.full?.(arms, supply)) return 'You are full'; return cash < g.price ? 'Not enough cash' : null
}
export function buy(g, arms, supply, wallet) { if (refusal(g, arms, supply, wallet.cash) || !wallet.spend(g.price)) return false; g.give(arms, supply); return true }

const REACH = 1.7, SLOT = { mg: 5, bazooka: 6 }, $ = id => document.getElementById(id);
export class Store {
    constructor(E) {
        this.E = E; this.rows = GOODS.map(g => {
            const row = document.createElement('li'), about = document.createElement('div'), name = document.createElement('b'), text = document.createElement('p'), b = document.createElement('button'); name.textContent = g.name; text.textContent = g.text; b.className = 'primary'; b.onclick = () => this.buy(g); about.append(name, text); row.append(about, b); $('goods').append(row); return { g, b }
        })
    }
    // The counter within reach, or null. purposes.js sets b.till.
    till() {
        const pl = this.E.player; for (const ch of this.E.localChunks()) for (const b of ch.buildings) { const p = b.till; if (p?.alive && b.use === 'weapons' && Math.abs(pl.y - (p.y - p.h / 2)) < 1.2 && Math.hypot(Math.max(0, Math.abs(pl.x - p.x) - p.w / 2), Math.max(0, Math.abs(pl.z - p.z) - p.d / 2)) < REACH) return b } return null
    }
    hint() { return this.till() ? 'E · Buy weapons' : null }
    interact() { const b = this.till(); if (!b) return false; $('storeName').textContent = b.name; this.render(); this.E.showStore(true); return true }
    buy(g) {
        const E = this.E, W = E.weapons, wallet = E.heist.wallet; if (!buy(g, W.arms, W.supply, wallet)) return; E.heist.saveMoney(); W.saveArms(); W.changed(); E.sound(SLOT[g.id] ? 'load' : 'good'); if (SLOT[g.id]) E.selectTool(SLOT[g.id]);
        $('storeNote').textContent = SLOT[g.id] ? g.name + ' bought. It is on key ' + SLOT[g.id] + '.' : g.name + ' bought.'; this.render()
        // A button that has just been switched off would drop the keyboard focus.
        if (!document.activeElement || document.activeElement === document.body || document.activeElement.disabled) $('closeStore').focus()
    }
    render() {
        const W = this.E.weapons, { cash, safe } = this.E.heist.wallet; for (const { g, b } of this.rows) { const no = refusal(g, W.arms, W.supply, cash); b.disabled = !!no; b.textContent = no && no !== 'Not enough cash' ? no : dollars(g.price); b.setAttribute('aria-label', g.name + ', ' + dollars(g.price) + (no ? ', ' + no.toLowerCase() : '')) }
        $('storeAmmo').textContent = [W.arms.mg && W.arms.rounds + ' rounds', W.arms.bazooka && W.arms.rockets + (W.arms.rockets === 1 ? ' rocket' : ' rockets'), W.supply.left + (W.supply.left === 1 ? ' charge' : ' charges')].filter(Boolean).join(' · ');
        $('storeHelp').textContent = safe ? 'Stores only take cash. Your safe holds ' + dollars(safe) + ': take some out at the embassy.' : 'Stores only take cash. Banks keep plenty of it.'
    }
}

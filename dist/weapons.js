// What the player carries: fists, a pistol that never runs dry, and a few explosive charges.
// Fists only affect people. The pistol also breaks window glass. Charges are the only thing that damages anything else.
// Supply is pure and tested in tests/. Weapons connects it to the running game through E, the engine helpers from game.js.
import * as THREE from './three.module.min.js';
import { VEHICLES } from './models.js';
import { GLASS, paneHit, Shards } from './glass.js';

export const MAX_CHARGES = 5, FUSE = 5;      // charges carried when full, and seconds from setting one to the bang
export const BLAST = 4;                   // metres; pieces and people inside this are hit. Any building falls to three well-placed charges or fewer
const PUNCH_REACH = 2.3, PISTOL_RANGE = 70, SET_REACH = 4.5, SUPPLY_REACH = 2.4;
const HEAD = 1.46, WARDEN_SHOTS = 2; // height of the chin on a body of scale 1; body shots a warden can take
const PUNCH_WAIT = .36, SHOT_WAIT = .24, SET_WAIT = .5;
export const FISTS = 1, PISTOL = 2, CHARGE = 3; // hotbar slots

export class Supply {
    constructor(n = MAX_CHARGES) { this.set(n) }
    // Old or damaged saves have no usable number: start those with a full set.
    set(n) { this.left = Number.isInteger(n) ? Math.min(MAX_CHARGES, Math.max(0, n)) : MAX_CHARGES }
    get full() { return this.left >= MAX_CHARGES }
    take() { if (this.left < 1) return false; this.left--; return true }
    refill() { const n = MAX_CHARGES - this.left; this.left = MAX_CHARGES; return n }
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), holds = (b, p) => p.x > b.minX - .05 && p.x < b.maxX + .05 && p.z > b.minZ - .05 && p.z < b.maxZ + .05 && p.y + .1 < b.maxY;
// The box a person fills right now, depending on whether they stand, sit or lie.
function bodyBox(p, seated) {
    const s = p.scale; if (p.act === 'sleep') { const y = p.y + (p.spot?.h || .5); return { minX: p.x - .75, maxX: p.x + .75, minY: y - .1, maxY: y + .5, minZ: p.z - .75, maxZ: p.z + .75 } }
    const r = (p.six ? .5 : .33) * s, h = (p.six ? 1.5 : seated ? 1.5 : 1.95) * s; // six legs: wider and lower
    return { minX: p.x - r, maxX: p.x + r, minY: p.y, maxY: p.y + h, minZ: p.z - r, maxZ: p.z + r }
}

export class Weapons {
    constructor(E, charges) {
        this.E = E; this.supply = new Supply(charges); this.live = []; this.late = []; this.flashes = []; this.wait = 0; this.swing = 0; this.kick = 0; this.side = 1; this.shake = 0; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
        this.o = V(); this.d = V(); this.shards = new Shards(E.scene, E.floorAt); this.models()
    }
    // ---------- What is drawn in the hands ----------
    models() {
        const E = this.E, held = this.held = new THREE.Group(); E.camera.add(held);
        const put = (g, geo, mat, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(E.geo[geo], E.mats[mat].clone()); m.material.color.set(c); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(w, h, d); g.add(m); return m };
        const SKIN = 0xd9a07c, SLEEVE = 0x27343c, STEEL = 0x4a5258;
        // A fist at the origin with the forearm running back towards the player.
        const fist = (g, k = 1, arm = .42) => { put(g, 'cyl', 'plain', 0, -.01, .09 + arm / 2, .125, arm, .125, SLEEVE, Math.PI / 2); put(g, 'cyl', 'plain', 0, -.005, .10, .085, .08, .08, SKIN, Math.PI / 2); put(g, 'ball', 'plain', 0, 0, .01, .13, .125, .15, SKIN); for (let i = 0; i < 4; i++)put(g, 'ball', 'plain', (i - 1.5) * .029, .012 - Math.abs(i - 1.4) * .005, -.058, .036, .066, .06, SKIN); put(g, 'ball', 'plain', -k * .045, -.040, -.045, .085, .038, .045, SKIN, 0, k * .4) };
        this.fists = [1, -1].map(k => { const g = new THREE.Group(); fist(g, k, 1.1); held.add(g); return g });
        const gun = this.gun = new THREE.Group(); held.add(gun); { const h = new THREE.Group(); fist(h); h.position.set(0, -.075, .055); gun.add(h) }
        put(gun, 'box', 'metal', 0, .035, -.075, .036, .044, .235, STEEL); put(gun, 'box', 'metal', 0, .004, -.065, .030, .026, .20, 0x1c2023); put(gun, 'box', 'rubber', 0, -.045, .03, .030, .11, .045, 0x17191b, -.2); put(gun, 'cyl', 'metal', 0, .037, -.196, .017, .012, .017, 0x050607, Math.PI / 2); put(gun, 'box', 'plain', 0, .063, -.18, .005, .012, .008, 0xf4ca83); for (const k of [-1, 1]) put(gun, 'box', 'plain', k * .010, .062, .030, .006, .011, .008, 0xf4f4ec); put(gun, 'box', 'metal', 0, -.026, -.045, .008, .005, .05, STEEL);
        this.muzzle = new THREE.Mesh(E.geo.ball, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .95, depthWrite: false })); this.muzzle.position.set(0, .037, -.25); this.muzzle.scale.set(.07, .07, .13); this.muzzle.visible = false; gun.add(this.muzzle);
        const pack = this.pack = new THREE.Group(); held.add(pack); pack.add(this.chargeModel()); { const h = new THREE.Group(); fist(h); h.position.set(.06, -.12, .06); h.rotation.x = .35; pack.add(h) } pack.scale.setScalar(.7);
        // The repair tool is not a weapon, but it is held in the same hand.
        const fix = this.fix = new THREE.Group(); held.add(fix); put(fix, 'box', 'rubber', 0, -.04, 0, .12, .35, .14, 0x354e4f); put(fix, 'box', 'metal', 0, .22, 0, .28, .32, .20, 0x6c9d82); put(fix, 'box', 'glow', 0, .23, -.12, .22, .22, .06, 0xaff2b1); fix.scale.setScalar(.72);
        held.visible = false
    }
    // A charge lying on its back: x and z across, y away from the surface it sits on.
    chargeModel() {
        const E = this.E, g = new THREE.Group(), put = (geo, mat, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(E.geo[geo], E.mats[mat].clone()); m.material.color.set(c); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(w, h, d); g.add(m); return m };
        put('box', 'rubber', 0, .03, 0, .30, .06, .22, 0x1b1f21); for (const x of [-.085, 0, .085]) put('cyl', 'fabric', x, .075, 0, .08, .20, .08, 0xb8402c, Math.PI / 2); for (const z of [-.055, .055]) put('box', 'plain', 0, .085, z, .28, .075, .018, 0x17191b); put('box', 'metal', 0, .125, 0, .11, .03, .085, 0x3a4246);
        g.lamp = put('ball', 'neon', .028, .147, 0, .030, .022, .030, 0xff2a18); g.lamp.material.emissive?.set(0xff2a18); put('box', 'screen', -.02, .142, 0, .045, .004, .045, 0x7de0c0); return g
    }
    // ---------- Aiming ----------
    eye() { this.E.camera.getWorldDirection(this.d); this.o.copy(this.E.camera.position) }
    // The first solid thing on a line, ignoring boxes for which skip() is true (such as the chair a person sits in).
    cast(o, d, limit, skip = null) {
        const E = this.E; let t = limit, box = null; const test = (b, p) => { if (!E.activePart(p) || skip?.(b)) return; const r = E.rayAABB(b, o, d, t); if (r !== null && r > .02 && r < t) { t = r; box = b } };
        for (const ch of E.localChunks(E.player.x, E.player.z, 2)) { for (const c of ch.colliders) if (!c.door || E.doorShut(c.door)) test(c, c.p); for (const f of ch.floors) test(f, f.p); for (const q of ch.doors) if (!q.shutter && E.doorShut(q)) test(q.c, q.p) }
        let ground = false; if (d.y < 0) { const r = (.035 - o.y) / d.y; if (r < t) { t = r; box = null; ground = true } }
        return t < limit ? { t, box, ground, point: o.clone().addScaledVector(d, t) } : null
    }
    // What a bullet meets: the first thing that stops it (at), and the unbroken panes it goes through on the way (panes).
    // It flies on through glass in a wall (p.window), broken or not. Glass on furniture breaks, but what is behind it stops the bullet.
    trace(o, d, limit, skip = null) {
        const E = this.E, open = new Set(), panes = new Map(), near = (p, b, t) => ['x', 'y', 'z'].every(a => { const q = o[a] + d[a] * t, A = a.toUpperCase(); return q > b['min' + A] - .15 && q < b['max' + A] + .15 }); let at;
        while ((at = this.cast(o, d, limit, b => open.has(b) || skip?.(b)))?.box?.p) {
            const { box: b } = at, p = b.p; let hit = null; for (const e of p.entries) if (GLASS.has(e.batch.mat)) { const t = paneHit(e, E.rayAABB, o, d, limit); if (t !== null && near(p, b, t) && (p.window || t < at.t + .15) && (!hit || t < hit.t)) hit = { e, t } }
            if (hit && !hit.e.broken) panes.set(hit.e, hit.t); if (!hit || !p.window) break; open.add(b)
        }
        // Glass doors that stand open or slide have no box of their own.
        const end = at ? at.t : limit; for (const ch of E.localChunks(E.player.x, E.player.z, 2)) for (const q of ch.doors) if (!q.shutter && !q.house && E.activePart(q.p)) for (const { e } of q.leaves) if (!e.broken && GLASS.has(e.batch.mat)) { const t = paneHit(e, E.rayAABB, o, d, end); if (t !== null) panes.set(e, t) }
        return { at, panes: [...panes].map(([e, t]) => ({ e, t })) }
    }
    // Distance to the first moving car on a line, or the car the player left standing.
    traffic(o, d, limit) {
        let t = limit; const own = this.E.getParked(), cars = own ? [...this.E.life.cars, { ...own, L: VEHICLES[own.type].L, W: VEHICLES[own.type].W }] : this.E.life.cars; for (const c of cars) { const s = Math.sin(c.yaw), q = Math.cos(c.yaw), x = o.x - c.x, z = o.z - c.z, L = c.L / 2, W = c.W / 2, r = this.E.rayAABB({ minX: -W, maxX: W, minY: .2, maxY: VEHICLES[c.type].H || 1.45, minZ: -L, maxZ: L }, { x: x * q - z * s, y: o.y, z: x * s + z * q }, { x: d.x * q - d.z * s, y: d.y, z: d.x * s + d.z * q }, t); if (r !== null && r < t) t = r } return t
    }
    clearTo(p, x, y, z) { const o = this.o, d = V(x - o.x, y - o.y, z - o.z), l = d.length(); if (l < .05) return true; d.divideScalar(l); return !this.cast(o, d, l - .1, b => holds(b, p)) }
    // Whether the line of fire passes a standing person above the shoulders.
    atHead(p) { const o = this.o, d = this.d, k = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / (d.x * d.x + d.z * d.z || 1); return o.y + d.y * k > p.y + HEAD * p.scale }
    // The person a shot would hit, or null.
    inSights() {
        this.eye(); const E = this.E, car = this.traffic(this.o, this.d, PISTOL_RANGE), hits = [];
        for (const p of E.life.people) { if (p.state === 'down') continue; const t = E.rayAABB(bodyBox(p, E.life.seated(p)), this.o, this.d, car); if (t !== null) hits.push([t, p]) }
        hits.sort((a, b) => a[0] - b[0]); for (const [t, p] of hits) { const w = this.trace(this.o, this.d, t, b => holds(b, p)); if (!w.at) return { p, t, head: this.atHead(p), panes: w.panes } } return null
    }
    // The person a punch would hit: the one nearest the middle of the view within reach.
    inReach() {
        this.eye(); const E = this.E, pl = E.player, fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw); let best = null, score = 0;
        for (const p of E.life.people) { if (p.state === 'down' || Math.abs(p.y - pl.y) > 1.3) continue; const dx = p.x - pl.x, dz = p.z - pl.z, l = Math.hypot(dx, dz) || .01; if (l > PUNCH_REACH) continue; const c = l < .5 ? 1 : (dx * fx + dz * fz) / l, v = c + (PUNCH_REACH - l) * .2; if (c < .7 || v <= score || !this.clearTo(p, p.x, p.y + (E.life.seated(p) || p.act === 'sleep' ? .9 : 1.2) * p.scale, p.z)) continue; best = p; score = v }
        return best
    }
    // Where a charge would go: on the surface in front, or on the ground at the player's feet.
    place() {
        this.eye(); const E = this.E, h = this.cast(this.o, this.d, SET_REACH), pl = E.player, n = V(0, 1, 0);
        if (!h) { const fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw), far = this.cast(this.o, V(fx, 0, fz), 1.1), k = far ? Math.max(0, far.t - .25) : .9, x = pl.x + fx * k, z = pl.z + fz * k; return { point: V(x, E.floorAt(x, z, pl.y, pl.y), z), n, part: null } }
        if (h.box) { const b = h.box, q = h.point; let best = 1e9; for (const [a, lo, hi] of [['x', 'minX', 'maxX'], ['y', 'minY', 'maxY'], ['z', 'minZ', 'maxZ']]) for (const [v, s] of [[b[lo], -1], [b[hi], 1]]) { const e = Math.abs(q[a] - v); if (e < best) { best = e; n.set(0, 0, 0); n[a] = s } } }
        return { point: h.point, n, part: h.box?.p || null }
    }
    // ---------- Using them ----------
    use(slot) {
        if (this.wait > 0) return; if (slot === FISTS) this.punch(); else if (slot === PISTOL) this.shoot(); else if (slot === CHARGE) this.setCharge()
    }
    punch() {
        const E = this.E, p = this.inReach(), pl = E.player; this.wait = PUNCH_WAIT; this.swing = 1; this.side = -this.side; if (!p) { E.sound('whoosh'); return }
        E.sound('punch'); E.life.down(p, pl.x, pl.z, 1); this.felled(p); E.cover.event('attack', p.x, p.z); E.life.scare(p.x, p.z, 9)
    }
    shoot() {
        const E = this.E, hit = this.inSights(), pl = E.player; this.wait = SHOT_WAIT; this.kick = 1; E.sound('shot');
        const car = hit ? 0 : this.traffic(this.o, this.d, PISTOL_RANGE), w = hit ? null : this.trace(this.o, this.d, car), t = hit ? hit.t : w.at?.t ?? car, end = this.o.clone().addScaledVector(this.d, t);
        this.tracer(end); if (hit) { const p = hit.p; p.shots = (p.shots || 0) + 1; if (p.warden && !hit.head && p.shots < WARDEN_SHOTS) { p.stun = .4; E.sound('punch', .7); E.puff(end.x, end.y, end.z, .25, 2); E.notify('Warden hit! One more, or aim for the head') } else { E.life.down(p, pl.x, pl.z, 1.6); E.notify(hit.head ? 'Headshot! ' + p.name + ' is out cold' : p.name + ' is out cold') } } else if (t < PISTOL_RANGE) { const metal = !w.at || w.at.box?.p?.entries.some(e => e.batch.mat === 'carPaint'); this.flash(end, metal ? 0xfff2c8 : 0xffd9a0, metal ? .22 : .10, .12); if (!metal) E.puff(end.x, end.y, end.z, .22, 2); }
        this.shatter((hit || w).panes);
        E.cover.event('shot', pl.x, pl.z); if (hit) E.cover.event('attack', hit.p.x, hit.p.z); E.life.scare(pl.x, pl.z, 24); if (hit) E.life.scare(hit.p.x, hit.p.z, 12)
    }
    shatter(panes) {
        let first = null; for (const { e, t } of panes) if (this.E.breakPane(e)) { const at = this.o.clone().addScaledVector(this.d, t); this.shards.burst(e, at, this.d); if (!first || t < first.t) first = { t, at } }
        // Heard just after the shot, which would drown it out.
        if (first) setTimeout(() => this.E.sound('glass', this.E.nearness(first.at.x, first.at.z)), 60)
    }
    felled(p) { this.E.notify(p.name + ' is out cold') }
    setCharge() {
        const E = this.E; this.wait = SET_WAIT; if (!this.supply.take()) { E.sound('bad'); E.notify('No charges left. Restock in the weapons room at the embassy.'); return }
        const { point, n, part } = this.place(), m = this.chargeModel(); m.position.copy(point); m.quaternion.setFromUnitVectors(V(0, 1, 0), n); E.scene.add(m);
        this.live.push({ m, part, left: FUSE, beep: 0 }); this.swing = 1; E.sound('set'); E.notify('Charge set. ' + FUSE + ' seconds. Get clear!'); this.changed()
    }
    changed() { this.E.save(); this.render() }
    // ---------- Restocking ----------
    // The charge crate in the embassy, when it is within reach.
    station() { const pl = this.E.player, p = this.E.chunkAt(pl.x, pl.z)?.supply; return p && Math.abs(pl.y - (p.y - p.h / 2)) < 1.2 && Math.hypot(Math.max(0, Math.abs(pl.x - p.x) - p.w / 2), Math.max(0, Math.abs(pl.z - p.z) - p.d / 2)) < SUPPLY_REACH - 1 ? p : null }
    hint() { const p = this.station(); return !p ? null : !p.alive ? 'The charge crate is destroyed. Repair it to restock' : this.supply.full ? 'Charges full · ' + MAX_CHARGES + ' / ' + MAX_CHARGES : 'E · Restock charges · ' + this.supply.left + ' / ' + MAX_CHARGES }
    interact() {
        const p = this.station(), E = this.E; if (!p) return false; if (!p.alive) { E.notify('The charge crate is destroyed. Repair it first (4).'); return true }
        if (this.supply.full) { E.notify('You already carry all ' + MAX_CHARGES + ' charges.'); return true }
        this.supply.refill(); E.sound('good'); E.notify('Restocked: ' + MAX_CHARGES + ' charges'); this.changed(); return true
    }
    // ---------- Explosions ----------
    explode(c) {
        const E = this.E, q = c.m.position.clone(); E.scene.remove(c.m); this.dispose(c.m);
        const far = E.camera.position.distanceTo(q); E.sound('boom', Math.max(.2, 1 / (1 + (far / 40) ** 2))); if (!this.calm) this.shake = Math.max(this.shake, Math.min(1, 9 / Math.max(6, far)));
        this.flash(q, 0xfff0c0, 2.6, .16); this.flash(q, 0xff8a2a, 4.6, .42); for (let i = 0; i < 5; i++)this.flash(q.clone().add(V((Math.random() - .5) * 4, Math.random() * 2.6, (Math.random() - .5) * 4)), i % 2 ? 0xffb44a : 0xe8501c, 1.4 + Math.random() * 1.5, .30 + Math.random() * .3);
        E.ring(q); E.puff(q.x, q.y + .6, q.z, 6, 14);
        let n = 0; for (const p of E.life.people.slice()) if (p.state !== 'down' && Math.hypot(p.x - q.x, p.y + .9 - q.y, p.z - q.z) < BLAST) { E.life.down(p, q.x, q.z, 4); n++ }
        for (const v of E.life.cars.slice()) if (Math.hypot(v.x - q.x, v.z - q.z) < BLAST * .75 && q.y < 4) { E.life.cars.splice(E.life.cars.indexOf(v), 1); E.fragment({ x: v.x, y: .8, z: v.z, w: v.W, h: 1.3, d: v.L, color: v.color.getHex() }, 12); E.puff(v.x, 1, v.z, 3, 5) }
        // The player may have driven far enough for the block to unload. Its damage waits until it is loaded again.
        const cut = E.chunkAt(q.x, q.z)?.detail ? this.wreck(q) : (this.late.push(q), 0);
        E.cover.event('destroy', q.x, q.z); E.life.scare(q.x, q.z, 34); E.notify(cut || n ? [cut && cut + ' pieces destroyed', n && n + (n === 1 ? ' resident' : ' residents') + ' out cold'].filter(Boolean).join(' · ') : 'The charge went off')
    }
    // Money survives a blast, so a vault can be blown open.
    wreck(q, show = true) {
        const hit = []; for (const ch of this.E.localChunks(q.x, q.z, 1)) for (const p of ch.parts) { if (!p.alive || p.occupied || p.loot) continue; const d = Math.hypot(Math.max(0, Math.abs(p.x - q.x) - p.w / 2), Math.max(0, Math.abs(p.y - q.y) - p.h / 2), Math.max(0, Math.abs(p.z - q.z) - p.d / 2)); if (d < BLAST) hit.push([d, p]) }
        hit.sort((a, b) => a[0] - b[0]); const every = Math.max(1, Math.floor(hit.length / 16)); let n = 0; for (const [, p] of hit) if (this.E.setAlive(p, false, show && n % every === 0)) n++; return n
    }
    // ---------- Effects ----------
    flash(at, color, size, life) { const m = new THREE.Mesh(this.E.geo.ball, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.copy(at); m.scale.setScalar(size * .3); this.E.scene.add(m); this.flashes.push({ m, size, age: 0, life }) }
    tracer(end) {
        this.E.camera.updateMatrixWorld(true); const a = this.muzzle.getWorldPosition(V()), l = a.distanceTo(end); if (l < 1) return; const m = new THREE.Mesh(this.E.geo.box, new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: .7, depthWrite: false })); m.position.copy(a).add(end).multiplyScalar(.5); m.lookAt(end); m.scale.set(.014, .014, l); this.E.scene.add(m); this.flashes.push({ m, age: 0, life: .06 })
    }
    dispose(o) { o.traverse(m => { if (m.isMesh) m.material.dispose() }) }
    clear() { for (const c of this.live) { this.E.scene.remove(c.m); this.dispose(c.m) } this.live.length = this.late.length = 0; this.shards.clear(); this.render() }
    reset() { this.clear(); this.supply.refill(); this.render() }
    // ---------- Frame ----------
    update(dt, slot, shown) {
        const E = this.E; this.wait = Math.max(0, this.wait - dt); this.swing = Math.max(0, this.swing - dt * 3.6); this.kick = Math.max(0, this.kick - dt * 6);
        for (const c of this.live.slice()) {
            c.left -= dt; if (c.left <= 0) { this.live.splice(this.live.indexOf(c), 1); this.explode(c); continue }
            if (c.part && !c.part.alive) { c.part = null; const q = c.m.position; q.y = E.floorAt(q.x, q.z, q.y, q.y); c.m.quaternion.identity() }
            c.beep -= dt; if (c.beep <= 0) { c.beep = c.left > 2 ? 1 : c.left > 1 ? .5 : .2; c.on = .1; if (E.camera.position.distanceTo(c.m.position) < 40) E.sound('beep') } c.on -= dt; c.m.lamp.scale.setScalar(c.on > 0 ? .075 : .026)
        }
        for (const q of this.late.slice()) if (E.chunkAt(q.x, q.z)?.detail) { this.late.splice(this.late.indexOf(q), 1); this.wreck(q, false) }
        this.shards.update(dt);
        for (const f of this.flashes.slice()) { f.age += dt; const k = f.age / f.life; if (k >= 1) { E.scene.remove(f.m); f.m.material.dispose(); this.flashes.splice(this.flashes.indexOf(f), 1); continue } if (f.size) f.m.scale.setScalar(f.size * (.3 + .7 * Math.sqrt(k))); f.m.material.opacity = .9 * (1 - k) }
        if (this.shake > .01) { const s = this.shake * .035, c = E.camera; c.rotation.x += (Math.random() - .5) * s; c.rotation.y += (Math.random() - .5) * s; c.rotation.z += (Math.random() - .5) * s; this.shake *= Math.pow(.03, dt) }
        this.held.visible = shown; if (shown) this.hands(slot);
        const next = this.live[0], text = next ? (this.live.length > 1 ? this.live.length + ' charges · ' : 'Charge · ') + Math.ceil(next.left) + ' s' : ''; if (text !== this.fuse) { this.fuse = text; const el = document.getElementById('fuse'); el.textContent = text; el.classList.toggle('hidden', !text) }
    }
    hands(slot) {
        const s = Math.sin(this.swing * Math.PI), k = this.kick * this.kick;
        // Empty hands stay out of sight until they are used, so the player looks harmless.
        this.fists.forEach((g, i) => { const side = i ? -1 : 1, on = slot === FISTS && this.swing > 0 && side === this.side; g.visible = on; if (on) { g.position.set(side * (.30 - s * .24), -.34 + s * .22, -.34 - s * .42); g.rotation.set(-.05 + s * .1, side * (.12 + s * .16), side * s * .5) } });
        this.gun.visible = slot === PISTOL; this.gun.position.set(.20, -.17 + k * .02, -.50 + k * .07); this.gun.rotation.set(k * .28, .03, 0); this.muzzle.visible = this.kick > .72;
        this.pack.visible = slot === CHARGE && this.supply.left > 0; this.pack.position.set(.30, -.27 + s * .08, -.64 - s * .22); this.pack.rotation.set(.75 - s * .4, -.25, .05);
        this.fix.visible = slot > CHARGE; this.fix.position.set(.62, -.53 + s * .15, -1.03 - s * .15); this.fix.rotation.set(.16 - s * .66, .22 + s * .12, -.28 + s * .31)
    }
    render() { const n = this.supply.left, el = document.getElementById('chargeCount'); el.textContent = n; el.classList.toggle('empty', !n); el.setAttribute('aria-label', n + (n === 1 ? ' charge left' : ' charges left')) }
}

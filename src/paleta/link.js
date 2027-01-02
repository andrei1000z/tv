// Legătura dintre telefon și ecran. Cele două se găsesc prin trei servere publice deodată (două MQTT din net.js și PeerJS),
// apoi vorbesc direct (WebRTC), fără ocol, ca mișcarea să ajungă pe ecran în câteva milisecunde.
// Dacă rețeaua nu lasă legătura directă, mișcarea merge prin serverele MQTT.
import { Net } from "../net.js";

const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => LETTERS[b & 31]).join("");
export const cleanCode = s => Array.from(String(s || "").toUpperCase()).filter(c => LETTERS.includes(c)).join("").slice(0, 8);
const now = () => performance.now();

// Codul din QR, întărit, ca să nu poată fi ghicit din mesaje
async function harden(code) {
  const enc = new TextEncoder(), key = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("paleta"), iterations: 60000 }, key, 192);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, "0")).join("");
}

// Ce simte telefonul, 38 de octeți: număr, clipă, rotație, viteza de rotire, viteza adunată din accelerații, locul și viteza socotite de telefon, semne.
// Viteza adunată (u) se tot rotește în jurul lui 65 m/s: diferența dintre două pachete e bună și dacă între ele s-au pierdut altele.
export const SIZE = 38;
export function pack(n, t, o) {
  const b = new ArrayBuffer(SIZE), d = new DataView(b), i16 = (at, L, k) => L.forEach((x, i) => d.setInt16(at + i * 2, Math.max(-32767, Math.min(32767, Math.round(x * k)))));
  d.setUint16(0, n & 65535); d.setUint16(2, Math.round(t * 1000) & 65535); i16(4, o.q, 32767); i16(12, o.w, 600); o.u.forEach((x, i) => d.setUint16(18 + i * 2, Math.round(x * 1000) & 65535)); i16(24, o.p, 5000); i16(30, o.v, 1500); d.setUint16(36, o.f); return b;
}
export function unpack(b) {
  const d = new DataView(b), take = (at, n, k) => Array.from({ length: n }, (_, i) => d.getInt16(at + i * 2) / k), q = take(4, 4, 32767), l = Math.hypot(...q) || 1;
  return { n: d.getUint16(0), ms: d.getUint16(2), q: q.map(x => x / l), w: take(12, 3, 600), u: [0, 1, 2].map(i => d.getUint16(18 + i * 2)), p: take(24, 3, 5000), v: take(30, 3, 1500), f: d.getUint16(36) };
}
// Cu cât s-a schimbat viteza între două pachete, în m/s
export const gain = (a, b) => a.map((x, i) => (((b[i] - x + 32768) & 65535) - 32768) / 1000);

// A treia cale, pe portul 443, ca orice pagină web: serverul public PeerJS. Merge și unde celelalte porturi sunt închise.
// Duce doar ce e făcut să ducă: propunerile prin care două browsere ajung să vorbească direct.
const PEER = window.PEER_SERVER || "wss://0.peerjs.com/peerjs";
class Door {
  constructor(me, on, changed) { this.me = me; this.on = on; this.changed = changed; this.wait = 800; this.open(); this.beat = setInterval(() => this.put({ type: "HEARTBEAT" }), 5000); }
  open() {
    clearTimeout(this.timer); this.drop(); let ws; try { ws = new WebSocket(`${PEER}?key=peerjs&id=${this.me}&token=${newCode()}&version=1.5.4`); } catch (e) { return this.later(); }
    this.ws = ws; ws.onclose = ws.onerror = () => { if (ws === this.ws) { this.drop(); this.later(); } };
    ws.onmessage = e => { let m; if (ws !== this.ws) return; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.type === "OPEN") { this.up = true; this.wait = 800; clearTimeout(this.timer); this.changed(); } else if (m.type === "ID-TAKEN" || m.type === "ERROR") { this.drop(); this.later(); } else if (m.src && m.payload) this.on(m.type, String(m.src), m.payload); };
    this.timer = setTimeout(() => { if (!this.up) { this.drop(); this.later(); } }, 8000);
  }
  drop() { const ws = this.ws; this.up = false; this.ws = null; if (ws) { ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch (e) {} } }
  later() { clearTimeout(this.timer); if (this.closed) return; this.timer = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 2, 15000); }
  put(m) { if (this.up && this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  close() { this.closed = true; clearTimeout(this.timer); clearInterval(this.beat); this.drop(); }
}

class Base {
  constructor(mine, theirs, on) {
    this.mine = mine; this.theirs = theirs; this.on = on; this.id = newCode(); this.heard = 0; this.direct = false; this.closed = false; this.queue = [];
    this.net = new Net({ game: "paleta", onData: (s, m) => s === mine && m && this.signal(m), onChange: up => this.netChanged(up) });
  }
  async open(code) {
    await this.net.start(await harden(code), [this.mine]); if (this.closed) return;
    this.room = "paleta-" + this.net.base.split("/")[1]; this.door = new Door(this.mine === "s" ? this.room : this.room + "-" + this.id, (type, src, p) => this.knock(type, src, p), () => this.netChanged(true));
  }
  post(m) { return this.net.send(this.theirs, m); }
  // propunerile și adresele pleacă pe toate căile; a = numărul încercării, ca dublurile să fie recunoscute
  relay(m, dst) {
    this.post(m); const base = { type: "data", connectionId: m.a };
    if (m.k === "ice") this.door.put({ type: "CANDIDATE", dst, payload: { candidate: m.c, ...base } });
    else if (m.d.type === "offer") this.door.put({ type: "OFFER", dst, payload: { sdp: m.d, ...base, metadata: { f: this.met ? 0 : 1 }, label: "sure", reliable: true, serialization: "json" } });
    else this.door.put({ type: "ANSWER", dst, payload: { sdp: m.d, ...base } });
  }
  netChanged() {}
  // canalele: „sure” ajung mereu și în ordine, „fast” contează doar ultima
  wire(pc, sure, fast, ready) {
    const open = () => { if (this.pc !== pc || this.direct || sure.readyState !== "open" || fast.readyState !== "open") return; this.direct = true; this.sure = sure; this.fast = fast; this.heard = now(); this.met = true; if (ready) ready(); this.changed(); };
    const shut = () => { if (this.pc === pc && this.direct) { this.direct = false; this.changed(); this.lostDirect(); } };
    sure.binaryType = fast.binaryType = "arraybuffer"; sure.onopen = fast.onopen = open; sure.onclose = fast.onclose = shut;
    sure.onmessage = e => { this.heard = now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; } this.take(m); };
    fast.onmessage = e => { this.heard = now(); if (e.data.byteLength === SIZE) this.on.pose && this.on.pose(unpack(e.data), now()); };
    open();
  }
  lostDirect() {}
  changed() { this.on.change && this.on.change(this); }
  send(m) {
    if (this.direct && this.sure.readyState === "open") { try { this.sure.send(JSON.stringify(m)); return; } catch (e) {} }
    this.post({ k: "m", id: this.peer || this.id, m });
  }
  drop() { const pc = this.pc; this.pc = null; this.direct = false; if (pc) { pc.onicecandidate = pc.onconnectionstatechange = pc.ondatachannel = null; try { pc.close(); } catch (e) {} } }
  close() { this.closed = true; this.drop(); this.net.close(); if (this.door) this.door.close(); clearInterval(this.beat); }
  // adresele pot sosi înaintea propunerii de care țin; a = numărul încercării
  async ice(m) { if (m.a !== this.attempt || !this.pc || !this.pc.remoteDescription) { this.queue.push(m); if (this.queue.length > 40) this.queue.shift(); return; } try { await this.pc.addIceCandidate(m.c); } catch (e) {} }
  async flush() { const q = this.queue.filter(m => m.a === this.attempt); this.queue = []; for (const m of q) await this.ice(m); }
}

// Ecranul: ascultă, ține minte un singur telefon și răspunde la cererile lui
export class ScreenLink extends Base {
  constructor(on) { super("s", "p", on); this.peer = null; }
  // dacă pagina s-a reîncărcat, telefonul care o aștepta se anunță din nou
  netChanged(up) { if (up && !this.asked) { this.asked = true; setTimeout(() => this.post({ k: "who" }), 250); } this.changed(); }
  get alive() { return !!this.peer && now() - this.heard < 2500; }
  // ce vine prin PeerJS: propunerea ține loc și de salut
  knock(type, src, p) {
    const id = src.slice(this.room.length + 1), a = p.connectionId; if (src.indexOf(this.room + "-") !== 0) return;
    if (type === "OFFER" && p.sdp) { if (id === this.peer || !this.alive) this.accept({ id, a, d: p.sdp, f: p.metadata && p.metadata.f }); }
    else if (type === "CANDIDATE" && p.candidate) this.ice({ a, c: p.candidate });
  }
  async signal(m) {
    if (!m.id || this.closed) return;
    if (m.id !== this.peer) { if (m.k !== "hi") return; if (this.alive) return this.post({ k: "busy", to: m.id }); this.enter(m.id); }
    else if (m.k === "hi" && m.f) this.enter(m.id); // același telefon, pagină reîncărcată
    this.heard = now();
    if (m.k === "hi") { this.post({ k: "ok", to: m.id }); this.changed(); }
    else if (m.k === "m") this.take(m.m);
    else if (m.k === "q" && !this.direct) { const b = Uint8Array.from(atob(m.q), c => c.charCodeAt(0)).buffer; if (b.byteLength === SIZE && this.on.pose) this.on.pose(unpack(b), now()); }
    else if (m.k === "ice") this.ice(m);
    else if (m.k === "sdp") this.accept(m);
  }
  enter(id) { if (id !== this.peer) { this.peer = id; if (!this.direct && this.guest !== id) this.drop(); } this.heard = now(); this.on.join && this.on.join(); }
  async accept(m) {
    if (m.a === this.attempt) return; this.drop(); this.attempt = m.a; this.guest = m.id;
    const pc = this.pc = new RTCPeerConnection({ iceServers: ICE }), ch = {}, to = m.id, dst = this.room + "-" + to, late = [];
    let sent = false; pc.onicecandidate = e => { if (!e.candidate) return; const c = { k: "ice", to, a: m.a, c: e.candidate.toJSON() }; sent ? this.relay(c, dst) : late.push(c); };
    pc.ondatachannel = e => { ch[e.channel.label] = e.channel; if (ch.sure && ch.fast) this.wire(pc, ch.sure, ch.fast, () => { if (to !== this.peer || m.f) this.enter(to); }); };
    try { await pc.setRemoteDescription(m.d); await pc.setLocalDescription(await pc.createAnswer()); if (this.pc !== pc) return; this.relay({ k: "sdp", to, a: m.a, d: pc.localDescription.toJSON() }, dst); sent = true; late.forEach(c => this.relay(c, dst)); await this.flush(); } catch (e) {}
  }
  take(m) { this.on.msg && this.on.msg(m); }
  forget() { this.drop(); this.peer = null; this.heard = 0; }
}

// Telefonul: strigă până îl aude ecranul, apoi propune legătura directă
export class PhoneLink extends Base {
  constructor(on, id) { super("p", "s", on); if (id) this.id = id; this.state = "search"; this.lastPose = 0; this.n = 0; }
  async open(code) { await super.open(code); this.beat = setInterval(() => this.tick(), 700); this.tick(); }
  netChanged(up) { if (up) this.tick(true); this.changed(); }
  get linked() { return this.heard > 0 && now() - this.heard < 4500; }
  tick(force) {
    if (this.closed) return;
    const t = now(), was = this.state; if (this.linked && this.state === "search") this.state = "on";
    if (this.state !== "busy" || t - this.busyAt > 3000) { if (!this.linked || force && !this.direct) { this.state = this.linked ? "on" : "search"; this.post({ k: "hi", id: this.id, f: this.met ? 0 : 1 }); } else this.state = "on"; }
    // o filă uitată în spate nu ține locul ocupat
    if (this.linked && !document.hidden) this.send({ c: "beat" });
    // dacă ecranul nu răspunde prin MQTT, propunerea pleacă oricum, prin PeerJS
    if (!this.direct && this.state !== "busy" && (this.linked ? !this.triedAt || t - this.triedAt > (this.tries > 2 ? 20000 : 7000) : this.door && this.door.up && (!this.triedAt || t - this.triedAt > 6000))) this.offer();
    if (was !== this.state) this.changed();
  }
  knock(type, src, p) { if (src !== this.room) return; if (type === "ANSWER" && p.sdp) this.answer({ a: p.connectionId, d: p.sdp }); else if (type === "CANDIDATE" && p.candidate) this.ice({ a: p.connectionId, c: p.candidate }); }
  answer(m) { const pc = this.pc; if (m.a !== this.attempt || !pc || this.answered === m.a) return; this.answered = m.a; pc.setRemoteDescription(m.d).then(() => this.flush()).catch(() => {}); }
  signal(m) {
    if (this.closed) return;
    if (m.k === "who") { this.heard = 0; this.triedAt = 0; this.tries = 0; this.drop(); return this.tick(true); }
    if (m.to !== this.id && m.id !== this.id) return;
    if (m.k === "busy") { this.state = "busy"; this.busyAt = now(); return this.changed(); }
    this.heard = now(); if (this.state !== "on") { this.state = "on"; this.changed(); this.tick(); }
    if (m.k === "ok") { this.met = true; if (!this.direct && !this.triedAt) this.offer(); }
    else if (m.k === "m") this.take(m.m);
    else if (m.k === "ice") this.ice(m);
    else if (m.k === "sdp") this.answer(m);
  }
  take(m) { this.on.msg && this.on.msg(m); }
  async offer() {
    this.triedAt = now(); this.tries = (this.tries || 0) + 1; const a = this.attempt = newCode(); this.drop();
    if (typeof RTCPeerConnection === "undefined") return;
    const pc = this.pc = new RTCPeerConnection({ iceServers: ICE }), sure = pc.createDataChannel("sure"), fast = pc.createDataChannel("fast", { ordered: false, maxRetransmits: 0 }), early = [];
    let sent = false;
    pc.onicecandidate = e => { if (!e.candidate) return; const c = { k: "ice", id: this.id, a, c: e.candidate.toJSON() }; sent ? this.relay(c, this.room) : early.push(c); };
    pc.onconnectionstatechange = () => { if (this.pc === pc && (pc.connectionState === "failed" || pc.connectionState === "closed")) { const was = this.direct; this.direct = false; if (was) { this.changed(); this.lostDirect(); } } };
    this.wire(pc, sure, fast, () => { this.state = "on"; });
    try { await pc.setLocalDescription(await pc.createOffer()); if (this.pc !== pc) return; this.relay({ k: "sdp", id: this.id, a, d: pc.localDescription.toJSON() }, this.room); sent = true; early.forEach(c => this.relay(c, this.room)); } catch (e) {}
  }
  lostDirect() { this.triedAt = 0; this.tries = 0; this.tick(true); }
  pose(t, o) {
    const b = pack(++this.n, t, o);
    if (this.direct && this.fast.readyState === "open") { if (this.fast.bufferedAmount < 2000) { try { this.fast.send(b); } catch (e) {} } return; }
    // prin servere ajunge mai rar, ca să nu le încarce
    if (now() - this.lastPose < 36 || !this.net.up) return;
    this.lastPose = now(); this.post({ k: "q", id: this.id, q: btoa(String.fromCharCode(...new Uint8Array(b))) });
  }
  // Telefonul s-a trezit: totul poate fi mort fără să știe
  wake() { if (now() - this.heard > 2500) { this.triedAt = 0; this.tries = 0; this.drop(); this.net.wake(); if (this.door) this.door.open(); } }
}

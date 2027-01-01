// Legătura dintre telefon și ecran. Cele două se găsesc prin trei servere publice deodată (două MQTT din net.js și PeerJS),
// apoi vorbesc direct (WebRTC), fără ocol, ca mișcarea să ajungă pe ecran în câteva milisecunde.
// Dacă rețeaua nu lasă legătura directă, mișcarea merge prin serverele MQTT.
import { Net, packet, text } from "../net.js";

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

// Poziția paletei, 30 de octeți: număr, timp, rotație, loc, viteză, viteză de rotire
export function pack(n, t, q, p, v, w) {
  const b = new ArrayBuffer(30), d = new DataView(b), i16 = (at, x) => d.setInt16(at, Math.max(-32767, Math.min(32767, Math.round(x))));
  d.setUint16(0, n & 65535); d.setUint16(2, Math.round(t * 1000) & 65535);
  q.forEach((x, i) => i16(4 + i * 2, x * 32767)); p.forEach((x, i) => i16(12 + i * 2, x * 5000)); v.forEach((x, i) => i16(18 + i * 2, x * 1500)); w.forEach((x, i) => i16(24 + i * 2, x * 600)); return b;
}
export function unpack(b) {
  const d = new DataView(b), take = (at, n, k) => Array.from({ length: n }, (_, i) => d.getInt16(at + i * 2) / k), q = take(4, 4, 32767), l = Math.hypot(...q) || 1;
  return { n: d.getUint16(0), ms: d.getUint16(2), q: q.map(x => x / l), p: take(12, 3, 5000), v: take(18, 3, 1500), w: take(24, 3, 600) };
}

// A treia cale, pe portul 443, ca orice pagină web: merge și unde celelalte porturi sunt închise.
// Duce aceleași mesaje criptate, dar numai prezentările, nu și mișcarea. Are aceeași formă ca legăturile din net.js.
const PEER = window.PEER_SERVER || "wss://0.peerjs.com/peerjs";
class Door {
  constructor(net, me, to) { this.net = net; this.me = me; this.to = new Map(to ? [[to, Infinity]] : []); this.slow = true; this.wait = 600; this.open(); }
  open() {
    clearTimeout(this.timer); this.drop(); this.last = Date.now(); let ws;
    try { ws = new WebSocket(`${PEER}?key=peerjs&id=${this.me}&token=${newCode()}&version=1.5.4`); } catch (e) { return this.later(); }
    this.ws = ws; ws.onclose = ws.onerror = () => { if (ws === this.ws) { this.drop(); this.later(); } };
    ws.onmessage = e => {
      let m; if (ws !== this.ws) return; this.last = Date.now(); try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.type === "OPEN") { this.up = true; this.wait = 600; clearTimeout(this.timer); this.net.changed(); }
      else if (m.type === "ID-TAKEN" || m.type === "ERROR") { this.drop(); this.later(); }
      else if (m.payload && typeof m.payload.p === "string") {
        if (this.to.get(m.src) !== Infinity) this.to.set(m.src, Date.now());
        const b = Uint8Array.from(atob(m.payload.p), c => c.charCodeAt(0)); let i = 1; while (b[i] & 128) i++; i++; const n = b[i] << 8 | b[i + 1];
        this.net.receive(new TextDecoder().decode(b.subarray(i + 2, i + 2 + n)), b.slice(i + 2 + n));
      }
    };
    this.timer = setTimeout(() => { if (!this.up) { this.drop(); this.later(); } }, 8000);
  }
  drop() { const was = this.up, ws = this.ws; this.up = false; this.ws = null; if (ws) { ws.onmessage = ws.onclose = ws.onerror = null; try { ws.close(); } catch (e) {} } if (was) this.net.changed(); }
  later() { clearTimeout(this.timer); if (this.net.closed) return; this.timer = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 2, 15000); }
  write(data) {
    if (!this.up || !this.ws || this.ws.readyState !== 1) return;
    if (data[0] !== 0x30) { this.last = Date.now(); return this.ws.send('{"type":"HEARTBEAT"}'); }
    const p = btoa(String.fromCharCode(...data)); for (const [dst, t] of this.to) { if (Date.now() - t > 30000) this.to.delete(dst); else this.ws.send(JSON.stringify({ type: "CANDIDATE", dst, payload: { p } })); }
  }
}
class Wire extends Net {
  // mișcarea (quick) nu trece pe la PeerJS
  async send(sub, data, quick) {
    if (!this.key || this.closed) return;
    const iv = crypto.getRandomValues(new Uint8Array(12)), body = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, this.key, new TextEncoder().encode(JSON.stringify([this.me + ++this.n, data]))), p = packet(0x30, text(this.base + sub), iv, new Uint8Array(body));
    for (const l of this.links) if (!quick || !l.slow) l.write(p);
  }
}

class Base {
  constructor(mine, theirs, on) {
    this.mine = mine; this.theirs = theirs; this.on = on; this.id = newCode(); this.heard = 0; this.direct = false; this.closed = false; this.queue = [];
    this.net = new Wire({ game: "paleta", onData: (s, m) => s === mine && m && this.signal(m), onChange: up => this.netChanged(up) });
  }
  async open(code) {
    await this.net.start(await harden(code), [this.mine]); if (this.closed) return;
    const room = "paleta-" + this.net.base.split("/")[1]; this.net.links.push(this.mine === "s" ? new Door(this.net, room + "-s") : new Door(this.net, room + "-p-" + this.id, room + "-s"));
  }
  post(m, quick) { return this.net.send(this.theirs, m, quick); }
  netChanged() {}
  // canalele: „sure” ajung mereu și în ordine, „fast” contează doar ultima
  wire(pc, sure, fast) {
    const open = () => { if (this.pc !== pc || this.direct || sure.readyState !== "open" || fast.readyState !== "open") return; this.direct = true; this.sure = sure; this.fast = fast; this.changed(); };
    const shut = () => { if (this.pc === pc && this.direct) { this.direct = false; this.changed(); this.lostDirect(); } };
    sure.binaryType = fast.binaryType = "arraybuffer"; sure.onopen = fast.onopen = open; sure.onclose = fast.onclose = shut;
    sure.onmessage = e => { this.heard = now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; } this.take(m); };
    fast.onmessage = e => { this.heard = now(); if (e.data.byteLength === 30) this.on.pose && this.on.pose(unpack(e.data), now()); };
    open();
  }
  lostDirect() {}
  changed() { this.on.change && this.on.change(this); }
  send(m) {
    if (this.direct && this.sure.readyState === "open") { try { this.sure.send(JSON.stringify(m)); return; } catch (e) {} }
    this.post({ k: "m", id: this.peer || this.id, m });
  }
  drop() { const pc = this.pc; this.pc = null; this.direct = false; if (pc) { pc.onicecandidate = pc.onconnectionstatechange = pc.ondatachannel = null; try { pc.close(); } catch (e) {} } }
  close() { this.closed = true; this.drop(); this.net.close(); clearInterval(this.beat); }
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
  async signal(m) {
    if (!m.id || this.closed) return;
    if (m.id !== this.peer) {
      if (m.k !== "hi") return;
      if (this.alive) return this.post({ k: "busy", to: m.id });
      this.peer = m.id; this.drop(); this.on.join && this.on.join();
    } else if (m.k === "hi" && m.f) this.on.join && this.on.join(); // același telefon, pagină reîncărcată
    this.heard = now();
    if (m.k === "hi") { this.post({ k: "ok", to: m.id }); this.changed(); }
    else if (m.k === "m") this.take(m.m);
    else if (m.k === "q" && !this.direct) { const b = Uint8Array.from(atob(m.q), c => c.charCodeAt(0)).buffer; this.on.pose && this.on.pose(unpack(b), now()); }
    else if (m.k === "ice") this.ice(m);
    else if (m.k === "sdp") {
      this.drop(); this.attempt = m.a;
      const pc = this.pc = new RTCPeerConnection({ iceServers: ICE }), ch = {};
      pc.onicecandidate = e => e.candidate && this.post({ k: "ice", to: m.id, a: m.a, c: e.candidate.toJSON() });
      pc.ondatachannel = e => { ch[e.channel.label] = e.channel; if (ch.sure && ch.fast) this.wire(pc, ch.sure, ch.fast); };
      try { await pc.setRemoteDescription(m.d); await pc.setLocalDescription(await pc.createAnswer()); if (this.pc !== pc) return; this.post({ k: "sdp", to: m.id, a: m.a, d: pc.localDescription.toJSON() }); await this.flush(); } catch (e) {}
    }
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
    const t = now(), was = this.state;
    if (this.state !== "busy" || t - this.busyAt > 3000) { if (!this.linked || force && !this.direct) { this.state = this.linked ? "on" : "search"; this.post({ k: "hi", id: this.id, f: this.met ? 0 : 1 }); } else this.state = "on"; }
    if (this.linked) this.send({ c: "beat" });
    if (this.linked && !this.direct && (!this.triedAt || t - this.triedAt > (this.tries > 2 ? 20000 : 7000))) this.offer();
    if (was !== this.state) this.changed();
  }
  signal(m) {
    if (this.closed) return;
    if (m.k === "who") { this.heard = 0; this.triedAt = 0; this.tries = 0; this.drop(); return this.tick(true); }
    if (m.to !== this.id && m.id !== this.id) return;
    if (m.k === "busy") { this.state = "busy"; this.busyAt = now(); return this.changed(); }
    this.heard = now(); if (this.state !== "on") { this.state = "on"; this.changed(); this.tick(); }
    if (m.k === "ok") { this.met = true; if (!this.direct && !this.triedAt) this.offer(); }
    else if (m.k === "m") this.take(m.m);
    else if (m.k === "ice") this.ice(m);
    else if (m.k === "sdp" && m.a === this.attempt && this.pc && !this.pc.currentRemoteDescription) { const pc = this.pc; pc.setRemoteDescription(m.d).then(() => this.flush()).catch(() => {}); }
  }
  take(m) { this.on.msg && this.on.msg(m); }
  async offer() {
    this.triedAt = now(); this.tries = (this.tries || 0) + 1; this.attempt = newCode(); this.drop();
    if (typeof RTCPeerConnection === "undefined") return;
    const pc = this.pc = new RTCPeerConnection({ iceServers: ICE }), sure = pc.createDataChannel("sure"), fast = pc.createDataChannel("fast", { ordered: false, maxRetransmits: 0 }), early = [];
    let sent = false;
    pc.onicecandidate = e => { if (!e.candidate) return; const c = { k: "ice", id: this.id, a: this.attempt, c: e.candidate.toJSON() }; sent ? this.post(c) : early.push(c); };
    pc.onconnectionstatechange = () => { if (this.pc === pc && (pc.connectionState === "failed" || pc.connectionState === "closed")) { const was = this.direct; this.direct = false; if (was) { this.changed(); this.lostDirect(); } } };
    this.wire(pc, sure, fast);
    try { await pc.setLocalDescription(await pc.createOffer()); if (this.pc !== pc) return; await this.post({ k: "sdp", id: this.id, a: this.attempt, d: pc.localDescription.toJSON() }); sent = true; early.forEach(c => this.post(c)); } catch (e) {}
  }
  lostDirect() { this.triedAt = 0; this.tries = 0; this.tick(true); }
  pose(t, q, p, v, w) {
    const b = pack(++this.n, t, q, p, v, w);
    if (this.direct && this.fast.readyState === "open") { if (this.fast.bufferedAmount < 2000) { try { this.fast.send(b); } catch (e) {} } return; }
    // prin servere ajunge mai rar, ca să nu le încarce
    if (now() - this.lastPose < 36 || !this.net.up) return;
    this.lastPose = now(); this.post({ k: "q", id: this.id, q: btoa(String.fromCharCode(...new Uint8Array(b))) }, true);
  }
  // Telefonul s-a trezit: totul poate fi mort fără să știe
  wake() { if (now() - this.heard > 2500) { this.triedAt = 0; this.tries = 0; this.drop(); this.net.wake(); } }
}

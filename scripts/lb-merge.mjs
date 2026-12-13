// Gộp điểm người chơi thành leaderboard.json (bảng Hôm nay và Tuần này, giờ Việt Nam).
// Chạy bởi GitHub Action mỗi ~15 phút. Không cần khóa bí mật: chỉ đọc tin công khai trên máy chủ phòng chơi.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const NS = "sm7d-k2v9q4";
const BROKERS = (process.env.BROKER ? [process.env.BROKER] : ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"]);
const OUT = process.env.OUT || "leaderboard.json";
const LISTEN_MS = +(process.env.LISTEN_MS || 6000);
const MAX_ROWS = 50;
const MAX_SCORE = 60000;

function vnDate(ms) { return new Date(ms + 7 * 3600 * 1000); }
export function dayKeyVN(ms) { return vnDate(ms).toISOString().slice(0, 10); }
export function weekKeyVN(ms) {
  const d = vnDate(ms);
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dow);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const wk = Math.ceil(((t - y0) / 86400000 + 1) / 7);
  return t.getUTCFullYear() + "-W" + (wk < 10 ? "0" : "") + wk;
}
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const word = (v) => (typeof v === "string" && /^[a-z0-9_]{1,24}$/.test(v) ? v : "");
const name = (v) => String(v == null ? "" : v).replace(/[\u0000-\u001f<>"'`&\\]/g, "").trim().slice(0, 16) || "Người chơi";

// Một dòng điểm hợp lệ, hoặc null
export function cleanEntry(id, e, key) {
  if (!e || typeof e !== "object" || e.k !== key) return null;
  const s = int(e.s, 0, MAX_SCORE), d = int(e.d, 0, 30);
  if (s === null || d === null) return null;
  return { id, n: name(e.n), c: word(e.c), a: word(e.a) || "none", m: word(e.m), l2: e.l2 ? 1 : 0, d, s, w: e.w ? 1 : 0, mp: e.mp ? 1 : 0, t: int(e.t, 0, 4e12) || 0 };
}
export function merge(old, msgs, now) {
  const dk = dayKeyVN(now), wk = weekKeyVN(now);
  const out = { v: 1, at: new Date(now).toISOString(), day: { k: dk, list: [] }, week: { k: wk, list: [] } };
  for (const [tab, key] of [["day", dk], ["week", wk]]) {
    const best = new Map();
    const keep = (e) => { if (e && (!best.has(e.id) || best.get(e.id).s < e.s)) best.set(e.id, e); };
    const prev = old && old[tab];
    if (prev && prev.k === key && Array.isArray(prev.list)) for (const e of prev.list) if (e && /^[a-z0-9]{8,16}$/.test(e.id)) keep(cleanEntry(e.id, Object.assign({}, e, { k: key }), key));
    for (const m of msgs) keep(cleanEntry(m.id, m[tab], key));
    out[tab].list = [...best.values()].sort((a, b) => b.s - a.s || a.t - b.t).slice(0, MAX_ROWS);
  }
  return out;
}
function listen(url) {
  return new Promise((resolve) => {
    const M = miniMqtt();
    const got = [];
    const c = M.connect(url, { clientId: "lb-" + Math.random().toString(36).slice(2, 10), keepalive: 30 });
    let done = false;
    const finish = (ok) => { if (done) return; done = true; c.end(true); resolve(ok ? got : null); };
    const fail = setTimeout(() => finish(false), 10000);
    c.on("error", () => finish(false));
    c.once("connect", () => {
      clearTimeout(fail);
      c.subscribe(NS + "/lb/+", { qos: 0 }, () => {});
      setTimeout(() => finish(true), LISTEN_MS);
    });
    c.on("message", (topic, payload) => {
      const id = topic.slice((NS + "/lb/").length);
      if (!/^[a-z0-9]{8,16}$/.test(id)) return;
      try {
        const txt = typeof payload === "string" ? payload : new TextDecoder().decode(payload);
        if (txt.length > 2000) return;
        const j = JSON.parse(txt);
        if (j && j.v === 1 && j.id === id) got.push({ id, day: j.day, week: j.week });
      } catch (e) { /* bỏ qua */ }
    });
  });
}
async function main() {
  let msgs = null;
  for (const b of BROKERS) { msgs = await listen(b); if (msgs) break; }
  if (!msgs) { console.log("Không kết nối được máy chủ, giữ nguyên bảng."); return; }
  let old = null;
  try { if (existsSync(OUT)) old = JSON.parse(readFileSync(OUT, "utf8")); } catch (e) { old = null; }
  const now = Date.now();
  const next = merge(old, msgs, now);
  const same = old && JSON.stringify({ d: old.day, w: old.week }) === JSON.stringify({ d: next.day, w: next.week });
  console.log("Nhận " + msgs.length + " người chơi · hôm nay " + next.day.list.length + " · tuần " + next.week.list.length + (same ? " · không đổi" : ""));
  if (!same) writeFileSync(OUT, JSON.stringify(next, null, 1) + "\n");
}
if (import.meta.url === "file://" + process.argv[1]) main();

// ---- MQTT tối giản (giống trong game) ----
function miniMqtt() {
  const te = new TextEncoder();
  function u8(arr) { return arr instanceof Uint8Array ? arr : new Uint8Array(arr); }
  function cat(parts) {
    let n = 0;
    for (const p of parts) n += p.length;
    const out = new Uint8Array(n);
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }
  function varLen(n) {
    const a = [];
    do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; a.push(d); } while (n > 0);
    return u8(a);
  }
  function strF(s) { const b = te.encode(s); return cat([u8([b.length >> 8, b.length & 255]), b]); }
  function pkt(type, flags, body) { return cat([u8([(type << 4) | flags]), varLen(body.length), body]); }

  function Client(url, opts) {
    this.url = url;
    this.opts = opts || {};
    this.connected = false;
    this.ls = {};
    this.subs = {};
    this.cbs = {};
    this.pid = 1;
    this.ended = false;
    this.buf = new Uint8Array(0);
    this._open();
  }
  Client.prototype.on = function (ev, fn) { (this.ls[ev] = this.ls[ev] || []).push(fn); return this; };
  Client.prototype.once = function (ev, fn) {
    const self = this;
    const w = function () { self.off(ev, w); fn.apply(null, arguments); };
    return this.on(ev, w);
  };
  Client.prototype.off = function (ev, fn) { const a = this.ls[ev]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } return this; };
  Client.prototype.removeAllListeners = function (ev) { if (ev) delete this.ls[ev]; else this.ls = {}; return this; };
  Client.prototype._emit = function (ev) {
    const args = Array.prototype.slice.call(arguments, 1);
    const a = (this.ls[ev] || []).slice();
    for (const f of a) { try { f.apply(null, args); } catch (e) { console.error(e); } }
  };
  Client.prototype._send = function (b) { try { if (this.ws && this.ws.readyState === 1) this.ws.send(b); } catch (e) { /* bỏ qua */ } };
  Client.prototype._open = function () {
    const self = this;
    let ws;
    try { ws = new WebSocket(this.url, ["mqtt"]); } catch (e) { setTimeout(function () { self._emit("error", e); }, 0); return; }
    ws.binaryType = "arraybuffer";
    this.ws = ws;
    this.buf = new Uint8Array(0);
    ws.onopen = function () {
      const ka = self.opts.keepalive || 30;
      const id = String(self.opts.clientId || "c" + Math.random().toString(36).slice(2, 10));
      const body = cat([strF("MQTT"), u8([4, 0x02, ka >> 8, ka & 255]), strF(id)]);
      self._send(pkt(1, 0, body));
    };
    ws.onmessage = function (ev) {
      if (!(ev.data instanceof ArrayBuffer)) return;
      self.buf = cat([self.buf, new Uint8Array(ev.data)]);
      self._parse();
    };
    ws.onerror = function (e) { self._emit("error", e || new Error("ws")); };
    ws.onclose = function () {
      const was = self.connected;
      self.connected = false;
      clearInterval(self.pingT);
      if (was) self._emit("close");
      if (!self.ended && self.opts.reconnectPeriod && self.everConnected) {
        setTimeout(function () { if (!self.ended) self._open(); }, self.opts.reconnectPeriod);
      }
    };
  };
  Client.prototype._parse = function () {
    for (;;) {
      const b = this.buf;
      if (b.length < 2) return;
      let mul = 1, len = 0, i = 1, d;
      do {
        if (i >= b.length) return;
        d = b[i++];
        len += (d & 127) * mul;
        mul *= 128;
        if (i > 5) { this.buf = new Uint8Array(0); return; }
      } while (d & 128);
      if (b.length < i + len) return;
      const type = b[0] >> 4, flags = b[0] & 15;
      const body = b.subarray(i, i + len);
      this.buf = b.slice(i + len);
      this._packet(type, flags, body);
    }
  };
  Client.prototype._packet = function (type, flags, body) {
    const self = this;
    if (type === 2) {   // CONNACK
      if (body[1] !== 0) { this._emit("error", new Error("connack " + body[1])); return; }
      const re = this.everConnected;
      this.connected = true;
      this.everConnected = true;
      clearInterval(this.pingT);
      this.pingT = setInterval(function () { self._send(u8([0xC0, 0])); }, (this.opts.keepalive || 30) * 800);
      if (re) for (const t in this.subs) this._sub(t, null);
      this._emit(re ? "reconnect" : "connect");
    } else if (type === 3) {   // PUBLISH
      const tl = (body[0] << 8) | body[1];
      const topic = new TextDecoder().decode(body.subarray(2, 2 + tl));
      let o = 2 + tl;
      const qos = (flags >> 1) & 3;
      if (qos > 0) {
        const id = (body[o] << 8) | body[o + 1];
        o += 2;
        if (qos === 1) this._send(u8([0x40, 2, id >> 8, id & 255]));
      }
      this._emit("message", topic, body.slice(o));
    } else if (type === 9) {   // SUBACK
      const id = (body[0] << 8) | body[1];
      const cb = this.cbs[id];
      delete this.cbs[id];
      if (cb) cb(body[2] === 0x80 ? new Error("suback") : null);
    }
  };
  Client.prototype._nextId = function () { this.pid = this.pid % 65535 + 1; return this.pid; };
  Client.prototype._sub = function (topic, cb) {
    const id = this._nextId();
    if (cb) this.cbs[id] = cb;
    this._send(pkt(8, 2, cat([u8([id >> 8, id & 255]), strF(topic), u8([0])])));
  };
  Client.prototype.subscribe = function (topic, opts, cb) {
    if (typeof opts === "function") { cb = opts; }
    this.subs[topic] = 1;
    this._sub(topic, cb || null);
    return this;
  };
  Client.prototype.unsubscribe = function (topic) {
    delete this.subs[topic];
    const id = this._nextId();
    this._send(pkt(10, 2, cat([u8([id >> 8, id & 255]), strF(topic)])));
    return this;
  };
  Client.prototype.publish = function (topic, msg, opts) {
    const pay = typeof msg === "string" ? te.encode(msg) : u8(msg);
    this._send(pkt(3, opts && opts.retain ? 1 : 0, cat([strF(topic), pay])));
    return this;
  };
  Client.prototype.end = function () {
    this.ended = true;
    clearInterval(this.pingT);
    this._send(u8([0xE0, 0]));
    this.connected = false;
    try { if (this.ws) this.ws.close(); } catch (e) { /* bỏ qua */ }
    return this;
  };
  return { connect: function (url, opts) { return new Client(url, opts); } };
}

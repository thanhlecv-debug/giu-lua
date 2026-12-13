// Gộp điểm người chơi thành leaderboard.json: bảng Hôm nay, Tuần này, Thử thách ngày (giờ Việt Nam),
// số tim/lời khen trong tuần và điểm chấm game. Chạy bởi GitHub Action mỗi 5 phút (GitHub có thể chạy trễ).
// Không cần khóa bí mật: chỉ đọc tin công khai (giữ lại) trên máy chủ phòng chơi.
// Phần lõi giữa hai dấu "LÕI" được sinh từ parts/lbcore.js, giống hệt mã trong game.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const NS = "sm7d-k2v9q4";
const BROKERS = (process.env.BROKER ? [process.env.BROKER] : ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"]);
const OUT = process.env.OUT || "leaderboard.json";
const CH_OUT = process.env.CH_OUT || "chars.json";
const LISTEN_MS = +(process.env.LISTEN_MS || 6000);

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

// ===== LÕI =====
// ----- Lõi gộp bảng xếp hạng: dùng chung cho trình duyệt (đọc trực tiếp) và GitHub Action -----
const LBC_MAX_SCORE = 60000, LBC_ROWS = 50;
const LBC_BAD = ["đụ", "địt", "đjt", "lồn", "cặc", "buồi", "đéo", "đĩ", "vcl", "vkl", "đmm", "dmm", "clm", "fuck", "shit", "bitch", "dick", "cunt", "pussy", "nigger", "fag"];
function lbcInt(v, lo, hi) { return Number.isInteger(v) && v >= lo && v <= hi ? v : null; }
function lbcWord(v) { return typeof v === "string" && /^[a-z0-9_]{1,24}$/.test(v) ? v : ""; }
function lbcId(v) { return typeof v === "string" && /^[a-z0-9]{8,16}$/.test(v) ? v : ""; }
function lbcName(v) { return lbcText(v, 16) || "Người chơi"; }
// Lọc chữ: bỏ ký tự điều khiển, đường link và từ tục cơ bản
function lbcText(v, max) {
  let s = String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f<>"'`&\\]/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/(https?:\/\/|www\.)\S*/gi, "").replace(/\b[\w-]+(\.[\w-]+)*\.(com|net|org|vn|io|me|ly|gg|xyz|info|co|app|link|top|site|online|tk|ru|cn|be|to|biz|club|shop|live|tv|cc)\b\S*/gi, "");
  const low = s.toLowerCase();
  for (const w of LBC_BAD) {
    let i = low.indexOf(w);
    while (i >= 0) { s = s.slice(0, i) + "*".repeat(w.length) + s.slice(i + w.length); i = low.indexOf(w, i + w.length); }
  }
  s = s.replace(/(^|[^a-zà-ỹ])(dm|đm|vl|cc|cl)(?=$|[^a-zà-ỹ])/gi, "$1**");
  return s.replace(/\s+/g, " ").trim().slice(0, max || 80);
}
function lbcEntry(id, e, key) {
  if (!e || typeof e !== "object" || e.k !== key) return null;
  const s = lbcInt(e.s, 0, LBC_MAX_SCORE), d = lbcInt(e.d, 0, 30);
  if (s === null || d === null) return null;
  const o = { id: id, n: lbcName(e.n), c: lbcWord(e.c), a: lbcWord(e.a) || "none", m: lbcWord(e.m), l2: e.l2 ? 1 : 0, d: d, s: s, w: e.w ? 1 : 0, mp: e.mp ? 1 : 0, t: lbcInt(e.t, 0, 4e12) || 0 };
  if (lbcWord(e.tw)) o.tw = lbcWord(e.tw);
  if (lbcInt(e.lv, 1, 999)) o.lv = e.lv;
  if (lbcWord(e.bd)) o.bd = lbcWord(e.bd);
  if (e.df === "h" || e.df === "x") o.df = e.df;
  if (typeof e.lk === "string" && /^[0-9a-z]{8,14}$/.test(e.lk)) o.lk = e.lk;
  return o;
}
// old: bảng cũ (leaderboard.json); msgs: [{id, day, week, ch}]; likes: [{id, wk, to, ku}]; rates: [{id, st, c, n, t}]
function lbcMerge(old, msgs, likes, rates, now, liveMark) {
  const dk = dayKeyVN(now), wk = weekKeyVN(now);
  const out = { v: 2, at: new Date(now).toISOString(), day: { k: dk, list: [] }, week: { k: wk, list: [] }, ch: { k: dk, list: [] } };
  for (const pair of [["day", dk], ["week", wk], ["ch", dk]]) {
    const tab = pair[0], key = pair[1];
    const best = new Map();
    const keep = function (e, live) {
      if (!e) return;
      const b = best.get(e.id);
      if (!b || b.s < e.s) { if (live && liveMark && (!b || b.s < e.s)) e.live = 1; best.set(e.id, e); }
    };
    const prev = old && old[tab];
    if (prev && prev.k === key && Array.isArray(prev.list)) for (const e of prev.list) if (e && lbcId(e.id)) keep(lbcEntry(e.id, Object.assign({}, e, { k: key }), key), false);
    for (const m of msgs) keep(lbcEntry(m.id, m[tab], key), true);
    out[tab].list = Array.from(best.values()).sort(function (a, b) { return b.s - a.s || a.t - b.t; }).slice(0, LBC_ROWS);
  }
  // Tim và lời khen trong tuần: mỗi người tính một lần cho mỗi người nhận
  const lk = {}, ku = {};
  const oldLk = old && old.likes && old.likes.k === wk ? old.likes : null;
  const fromMsg = {};
  for (const m of likes || []) {
    if (!m || !lbcId(m.id) || m.wk !== wk) continue;
    fromMsg[m.id] = 1;
    const seen = {};
    for (const t of (Array.isArray(m.to) ? m.to : []).slice(0, 60)) { if (lbcId(t) && t !== m.id && !seen[t]) { seen[t] = 1; lk[t] = (lk[t] || 0) + 1; } }
    const seenK = {};
    for (const t of (Array.isArray(m.ku) ? m.ku : []).slice(0, 60)) { if (lbcId(t) && t !== m.id && !seenK[t]) { seenK[t] = 1; ku[t] = (ku[t] || 0) + 1; } }
  }
  // Giữ số cũ khi tin gốc đã hết hạn trên máy chủ (lấy số lớn hơn)
  if (oldLk) {
    for (const k in oldLk.l || {}) if (lbcId(k) && lbcInt(oldLk.l[k], 0, 1e6) && (lk[k] || 0) < oldLk.l[k]) lk[k] = oldLk.l[k];
    for (const k in oldLk.u || {}) if (lbcId(k) && lbcInt(oldLk.u[k], 0, 1e6) && (ku[k] || 0) < oldLk.u[k]) ku[k] = oldLk.u[k];
  }
  out.likes = { k: wk, l: lk, u: ku };
  // Chấm điểm game: mỗi người một phiếu (phiếu mới nhất)
  const votes = new Map();
  const oldR = old && old.rate && Array.isArray(old.rate.v) ? old.rate.v : [];
  for (const r of oldR) if (r && lbcId(r.id) && lbcInt(r.st, 1, 5)) votes.set(r.id, { id: r.id, st: r.st, c: lbcText(r.c, 80), n: lbcName(r.n), t: lbcInt(r.t, 0, 4e12) || 0 });
  for (const r of rates || []) {
    if (!r || !lbcId(r.id) || !lbcInt(r.st, 1, 5)) continue;
    const v = { id: r.id, st: r.st, c: lbcText(r.c, 80), n: lbcName(r.n), t: lbcInt(r.t, 0, 4e12) || 0 };
    const b = votes.get(r.id);
    if (!b || b.t <= v.t) votes.set(r.id, v);
  }
  const vs = Array.from(votes.values()).sort(function (a, b) { return b.t - a.t; }).slice(0, 500);
  const sum = vs.reduce(function (a, v) { return a + v.st; }, 0);
  out.rate = { avg: vs.length ? Math.round(sum / vs.length * 10) / 10 : 0, n: vs.length, v: vs };
  return out;
}
// ===== HẾT LÕI =====
export { lbcMerge, lbcEntry, lbcText };

// ----- Nhân vật tự tạo: dữ liệu đã mã hoá bằng khoá suy từ tên đầy đủ (tên kèm 4 số). -----
// Máy chủ chỉ giữ bản mã. Người tạo đầu tiên giữ chỗ; chỉ ai biết tên đầy đủ (gửi kèm "au") mới ghi đè được.
const CH_MAX = 20000;
function chSha(s) { return createHash("sha256").update(s).digest("hex"); }
export function charMerge(old, msgs) {
  const c = Object.assign({}, old && old.c && typeof old.c === "object" ? old.c : {});
  for (const m of msgs || []) {
    if (!m || m.v !== 1 || !/^[0-9a-f]{16}$/.test(m.id || "")) continue;
    if (typeof m.iv !== "string" || !/^[A-Za-z0-9+/=]{12,24}$/.test(m.iv)) continue;
    if (typeof m.ct !== "string" || !/^[A-Za-z0-9+/=]{24,900}$/.test(m.ct)) continue;
    if (typeof m.au !== "string" || !/^[0-9a-f]{64}$/.test(m.au)) continue;
    const t = Number.isInteger(m.t) && m.t > 0 && m.t < 4e12 ? m.t : 0;
    const h = chSha(m.au).slice(0, 32);
    const prev = c[m.id];
    if (prev && prev.h !== h) continue;
    if (prev && prev.t >= t) continue;
    c[m.id] = { iv: m.iv, ct: m.ct, h: h, t: t };
  }
  const ids = Object.keys(c);
  if (ids.length > CH_MAX) {
    ids.sort(function (a, b) { return c[b].t - c[a].t; });
    for (const id of ids.slice(CH_MAX)) delete c[id];
  }
  return { v: 1, c: c };
}
// Giữ tên cũ cho mã kiểm thử trước đây
export const cleanEntry = lbcEntry;
export function merge(old, msgs, now) { return lbcMerge(old, msgs, [], [], now, false); }

function listen(url) {
  return new Promise((resolve) => {
    const M = miniMqtt();
    const got = { lb: [], like: [], rate: [], char: [] };
    const c = M.connect(url, { clientId: "lb-" + Math.random().toString(36).slice(2, 10), keepalive: 30 });
    let done = false;
    const finish = (ok) => { if (done) return; done = true; c.end(true); resolve(ok ? got : null); };
    const fail = setTimeout(() => finish(false), 10000);
    c.on("error", () => finish(false));
    c.once("connect", () => {
      clearTimeout(fail);
      for (const k of ["lb", "like", "rate", "char"]) c.subscribe(NS + "/" + k + "/+", { qos: 0 }, () => {});
      setTimeout(() => finish(true), LISTEN_MS);
    });
    c.on("message", (topic, payload) => {
      const cm = /^[^/]+\/char\/([0-9a-f]{16})$/.exec(topic);
      if (cm) {
        try {
          const txt = typeof payload === "string" ? payload : new TextDecoder().decode(payload);
          if (txt.length > 2000) return;
          const j = JSON.parse(txt);
          if (j && j.id === cm[1]) got.char.push(j);
        } catch (e) { /* bỏ qua */ }
        return;
      }
      const m = /^[^/]+\/(lb|like|rate)\/([a-z0-9]{8,16})$/.exec(topic);
      if (!m) return;
      try {
        const txt = typeof payload === "string" ? payload : new TextDecoder().decode(payload);
        if (txt.length > 4000) return;
        const j = JSON.parse(txt);
        if (!j || j.id !== m[2]) return;
        if (m[1] === "lb" && j.v === 1) got.lb.push({ id: j.id, day: j.day, week: j.week, ch: j.ch });
        if (m[1] === "like" && j.v === 1) got.like.push(j);
        if (m[1] === "rate" && j.v === 1) got.rate.push(j);
      } catch (e) { /* bỏ qua */ }
    });
  });
}
async function main() {
  let got = null;
  for (const b of BROKERS) { got = await listen(b); if (got) break; }
  if (!got) { console.log("Không kết nối được máy chủ, giữ nguyên bảng."); return; }
  let old = null;
  try { if (existsSync(OUT)) old = JSON.parse(readFileSync(OUT, "utf8")); } catch (e) { old = null; }
  const now = Date.now();
  const next = lbcMerge(old, got.lb, got.like, got.rate, now, false);
  const pick = (o) => JSON.stringify(o ? { d: o.day, w: o.week, c: o.ch, l: o.likes, r: o.rate } : null);
  const same = pick(old) === pick(next);
  console.log("Nhận " + got.lb.length + " điểm, " + got.like.length + " tim, " + got.rate.length + " phiếu · hôm nay " + next.day.list.length + " · tuần " + next.week.list.length + " · thử thách " + next.ch.list.length + (same ? " · không đổi" : ""));
  if (!same) writeFileSync(OUT, JSON.stringify(next) + "\n");
  let oldC = null;
  try { if (existsSync(CH_OUT)) oldC = JSON.parse(readFileSync(CH_OUT, "utf8")); } catch (e) { oldC = null; }
  const nextC = charMerge(oldC, got.char);
  const sameC = JSON.stringify(oldC) === JSON.stringify(nextC);
  console.log("Nhân vật: nhận " + got.char.length + " · tổng " + Object.keys(nextC.c).length + (sameC ? " · không đổi" : ""));
  if (!sameC) writeFileSync(CH_OUT, JSON.stringify(nextC) + "\n");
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

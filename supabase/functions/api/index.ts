// API de Matsebian Turnos para empleados (correo + PIN) y tabletas (identificador + PIN).
// El panel de dirección no pasa por aquí: entra con su cuenta y las reglas de la base.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
type O = Record<string, any>;
class E extends Error { constructor(m: string, public s = 400) { super(m); } }
const q = async (r: any) => { const { data, error } = await r; if (error) { console.error(error.message); throw new E("No se ha podido completar.", 500); } return data; };
const uno = async (c: string, id: string): Promise<O | null> => (await q(sb.from("docs").select("d").eq("c", c).eq("id", id).maybeSingle()))?.d ?? null;
const lista = (c: string): Promise<{ id: string; d: O }[]> => q(sb.from("docs").select("id,d").eq("c", c).limit(1000));
const semanas = (c: string, a: string, b: string): Promise<{ id: string; d: O }[]> => q(sb.from("docs").select("id,d").eq("c", c).gte("d->>lun", a).lte("d->>lun", b).limit(1000));
const mezcla = async (c: string, id: string, d: O) => { if (!await q(sb.rpc("doc_mezcla", { p_c: c, p_id: id, p_d: d }))) { const { error } = await sb.from("docs").insert({ c, id, d }); if (error) { if (error.code !== "23505") throw new E("No se ha podido guardar.", 500); await q(sb.rpc("doc_mezcla", { p_c: c, p_id: id, p_d: d })); } } };
// fechas en hora de Madrid
const mad = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value])); return { f: `${p.year}-${p.month}-${p.day}`, m: +p.hour * 60 + +p.minute }; };
const add = (f: string, n: number) => { const d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const mon = (f: string) => add(f, -((new Date(f + "T12:00:00Z").getUTCDay() + 6) % 7));
const fOk = (x: unknown) => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
const idOk = (x: unknown) => typeof x === "string" && /^[A-Za-z0-9_-]{4,40}$/.test(x);
const txt = (x: unknown, n: number) => String(x ?? "").slice(0, n);
const hex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
// intentos: se apunta antes de comprobar, y se borra si acierta
const freno = async (k: string, max: number) => { await q(sb.from("intentos").insert({ k })); const { count, error } = await sb.from("intentos").select("k", { count: "exact", head: true }).eq("k", k).gte("t", new Date(Date.now() - 9e5).toISOString()); if (error) throw new E("No se ha podido completar.", 500); if ((count ?? 0) > max) throw new E("Demasiados intentos. Espera 15 minutos.", 429); };
const limpia = (k: string) => q(sb.from("intentos").delete().eq("k", k));
const plantilla = async () => { const P: Record<string, O> = {}, S: Record<string, string> = {}; for (const r of await lista("plantilla")) for (const [p, x] of Object.entries(r.d.p || {}) as [string, O][]) if (x) { P[p] = x; S[p] = r.id; } return { P, S }; };
const con = (x: O | undefined, f: string) => (x?.con || []).find((c: O) => c.ini <= f && (!c.fin || c.fin >= f));
const MVb = { tur: 1, men: 1, vac: 1, ped: 1, nom: 1, doc: 1, per: 1 }, MV0: O = { Empleado: MVb, Encargado: { ...MVb, equ: 1 }, Gerente: { ...MVb, hor: 1, equ: 1, aus: 1, val: 1 } };
const rolDe = (x: O) => MV0[x.rol] ? x.rol : /Dirección|Supervisión/.test(x.rol || "") ? "Gerente" : "Empleado";
const mini = (x: O, tel = false): O => ({ nom: x.nom, ape: x.ape, cat: x.cat, ord: x.ord, plan: x.plan, con: (x.con || []).map((c: O) => ({ ini: c.ini, fin: c.fin, l: c.l, puesto: c.puesto })), ...(tel ? { tel: x.tel } : {}) });
const pinDe = async (p: string, x: O | undefined, pin: unknown) => { if (!x?.pin) throw new E("Esta persona aún no tiene PIN.", 403); await freno("p:" + p, 5); if (String(pin) !== String(x.pin)) throw new E("El PIN no es correcto.", 403); await limpia("p:" + p); };

async function quien(tk: unknown) {
  if (typeof tk !== "string" || tk.length < 40) throw new E("sesion", 401);
  const s = await q(sb.from("sesiones").select("p,exp,adm").eq("h", await hex(tk)).maybeSingle());
  if (!s || s.exp < new Date().toISOString()) throw new E("sesion", 401);
  const { P, S } = await plantilla(), x = P[s.p], h = mad().f, c = con(x, h);
  if (!c) throw new E("sesion", 401);
  const cfg = await uno("cfg", "main") || {}; if (s.adm && !(cfg.prueba?.on && await q(sb.rpc("admin_es", { p_id: s.adm })))) throw new E("sesion", 401);
  const rol = rolDe(x), V: O = { ...MV0[rol], ...(cfg.mov?.[rol] || {}) };
  return { p: s.p as string, x, l: c.l as string, P, S, cfg, rol, V, h, adm: s.adm as string | null };
}
type Q = Awaited<ReturnType<typeof quien>>;
const cfgMin = (c: O) => { const o: O = {}; for (const k of ["mov", "fest", "aus", "foto"]) if (c[k]) o[k] = c[k]; o.pr = c.pr?.preaviso != null ? { preaviso: c.pr.preaviso } : {}; if (c.locales) o.locales = c.locales.map((l: O) => ({ id: l.id, n: l.n, eq: l.eq, et: l.et, rg: l.rg, ho: l.ho })); return o; };

async function datos(u: Q) {
  const out: O[] = [], { p, l, V, h, P } = u, per: Record<string, O> = {};
  out.push({ c: "cfg", id: "main", d: cfgMin(u.cfg) });
  const { pin: _1, con: C, ...yo } = u.x; const mio: O = {};
  for (const k of ["nom", "ape", "cat", "ord", "plan", "rol", "nac", "email", "tel", "dir", "eme", "disp", "et"]) if (yo[k] !== undefined) mio[k] = yo[k];
  mio.con = (C || []).map((c: O) => ({ ini: c.ini, fin: c.fin, l: c.l, puesto: c.puesto, tipo: c.tipo, h: c.h, ad: (c.ad || []).map(({ coste: _2, ...a }: O) => a) })); per[p] = mio;
  const loc = new Set<string>();
  if (V.equ || V.val) for (const k in P) if (k !== p && con(P[k], h)?.l === l) { per[k] = mini(P[k], !!V.aus); loc.add(k); }
  for (const r of await semanas("semanas", add(mon(h), -56), add(mon(h), 70))) {
    const s = r.d, t: O = {}, ds: O = {}, todo = s.l === l && (V.equ || V.val) && (s.pub || V.aus || V.val);
    for (const id in s.t || {}) { const q0 = s.t[id]; if (!q0) continue; const mi = q0.p === p && s.pub && V.tur;
      if (!mi && !(todo && q0.p)) continue; const { ri, rx, v, vb, va, ...b } = q0; t[id] = V.hor && q0.p === p || V.val && s.l === l ? { ...b, ri, rx, v, vb, va } : b;
      if (!per[q0.p] && P[q0.p]) per[q0.p] = mini(P[q0.p]); }
    if (s.pub) for (const k in s.ds || {}) if (k.startsWith(p + "|")) ds[k] = s.ds[k];
    if (Object.keys(t).length || s.l === l) out.push({ c: "semanas", id: r.id, d: { l: s.l, lun: s.lun, pub: s.pub, t, ds } });
  }
  out.push({ c: "plantilla", id: l, d: { p: per } });
  for (const r of await lista("ausanual")) { const a: O = {}; for (const [id, x] of Object.entries(r.d.a || {}) as [string, O][]) if (x) { if (x.p === p) a[id] = x; else if (V.aus && loc.has(x.p)) a[id] = { p: x.p, tipo: x.tipo, est: x.est, d1: x.d1, d2: x.d2 }; } if (Object.keys(a).length) out.push({ c: "ausanual", id: r.id, d: { a } }); }
  if (V.men) for (const r of await lista("avisos")) if (!r.d.l || r.d.l === l) out.push({ c: "avisos", id: r.id, d: { ...r.d, le: r.d.le?.[p] ? { [p]: r.d.le[p] } : {} } });
  if (V.doc) for (const r of await lista("documentos")) if ((r.d.para || []).includes(p)) out.push({ c: "documentos", id: r.id, d: { t: r.d.t, x: r.d.x, m: r.d.m, aid: r.d.aid, hash: r.d.hash, cre: r.d.cre, para: [p], cs: r.d.cs?.[p] ? { [p]: "*" } : {}, fi: r.d.fi?.[p] ? { [p]: r.d.fi[p] } : {} } });
  if (V.nom) for (const r of await lista("nominas")) if (r.d.p === p) out.push({ c: "nominas", id: r.id, d: r.d });
  if (V.val) for (const r of await semanas("fichajes", add(mon(h), -56), h)) if (r.d.l === l) out.push({ c: "fichajes", id: r.id, d: r.d });
  return { p, docs: out, ...(u.adm ? { lista: gente(u.P, u.cfg, h) } : {}) };
}
// modo pruebas: dirección entra en la app de cualquiera
const gente = (P: Record<string, O>, cfg: O, h: string) => Object.keys(P).filter((k) => con(P[k], h)).map((k) => ({ p: k, n: `${P[k].nom} ${P[k].ape || ""}`.trim(), l: con(P[k], h).l, ln: (cfg.locales || []).find((l: O) => l.id === con(P[k], h).l)?.n || "", r: rolDe(P[k]) })).sort((a, b) => a.ln.localeCompare(b.ln) || a.n.localeCompare(b.n));
const sesion = async (p: string, dias: number, adm: string | null = null) => { const tk = crypto.randomUUID() + crypto.randomUUID(); await q(sb.from("sesiones").delete().lt("exp", new Date().toISOString())); await q(sb.from("sesiones").insert({ h: await hex(tk), p, adm, exp: new Date(Date.now() + dias * 864e5).toISOString() })); return tk; };
const jefe = async (jwt: unknown) => { const { data, error } = await sb.auth.getUser(txt(jwt, 4000)); if (error || !data.user || !await q(sb.rpc("admin_es", { p_id: data.user.id }))) throw new E("No tienes permiso para eso.", 403); return data.user; };
const claveOk = (x: unknown) => { const s = String(x ?? ""); if (s.length < 10 || s.length > 72) throw new E("La contraseña debe tener entre 10 y 72 caracteres."); return s; };
const cuenta = async (email: string, nombre: string, password: string) => { const id = await q(sb.rpc("usuario_id", { p_email: email })); const { error } = id ? await sb.auth.admin.updateUserById(id, { password, email_confirm: true }) : await sb.auth.admin.createUser({ email, password, email_confirm: true }); if (error) { console.error(error.message); throw new E(/weak|pwned|password/i.test(error.message) ? "Esa contraseña es demasiado fácil. Elige otra." : "No se ha podido crear la cuenta.", 400); } await q(sb.rpc("admin_pon", { p_email: email, p_nombre: nombre })); };
const invita = async (tk: unknown, ip: string) => { const h = await hex(txt(tk, 100)), v = await q(sb.from("invitaciones").select("h,email,nombre,exp").eq("h", h).maybeSingle()); if (!v || v.exp < new Date().toISOString()) { await freno("v:" + ip, 10); throw new E("Este enlace ya se ha usado o ha caducado.", 403); } return v; };
async function guarda(u: Q, b: O) {
  const { p, V, h, l } = u, d: O = b.d || {}, ya = new Date().toISOString();
  if (b.c === "plantilla" && V.per) { const x = d.p?.[p] || {}, o: O = {}; for (const k of ["tel", "dir", "eme"]) if (k in x) o[k] = txt(x[k], 200).trim(); if (x.disp) { o.disp = {}; for (const k in x.disp) if (/^[0-6]$/.test(k) && /^(no|\d\d:\d\d-\d\d:\d\d)?$/.test(String(x.disp[k]))) o.disp[k] = x.disp[k]; } if (!Object.keys(o).length) throw new E("Nada que guardar."); return mezcla("plantilla", u.S[p], { p: { [p]: o } }); }
  if (b.c === "ausanual" && V.ped) {
    for (const [id, x] of Object.entries(d.a || {}) as [string, O][]) {
      if (!idOk(id)) throw new E("Petición no válida.");
      let viejo: O | null = null, donde = ""; for (const r of await lista("ausanual")) if (r.d.a?.[id]) { viejo = r.d.a[id]; donde = r.id; }
      if (x === null) { if (viejo?.p !== p || viejo?.est !== "pend") throw new E("Esa petición ya no se puede retirar."); await mezcla("ausanual", donde, { a: { [id]: null } }); continue; }
      if (viejo || !fOk(x.d1) || !fOk(x.d2) || x.d2 < x.d1 || x.d1 < h || x.d2 > add(h, 550) || !["Vacaciones", "Asuntos propios", "Recuperación de festivo"].includes(x.tipo)) throw new E("Petición no válida.");
      await mezcla("ausanual", x.d1.slice(0, 4), { a: { [id]: { p, tipo: x.tipo, d1: x.d1, d2: x.d2, m1: !!x.m1, m2: !!x.m2, n: txt(x.n, 500), est: "pend", cre: h } } });
    } return;
  }
  if (b.c === "avisos" && V.men && idOk(b.id)) { const a = await uno("avisos", b.id); if (!a || (a.l && a.l !== l)) throw new E("Ese mensaje ya no está."); return mezcla("avisos", b.id, { le: { [p]: ya } }); }
  if (b.c === "documentos" && V.doc && idOk(b.id)) {
    const a = await uno("documentos", b.id), f = d.fi?.[p] || {}; if (!a || !(a.para || []).includes(p) || a.fi?.[p]) throw new E("Ese documento no se puede firmar.");
    if (a.m === "cod") { await freno("d:" + b.id + p, 5); if (await hex(b.id + p + txt(f.c, 12).trim()) !== a.cs?.[p]) throw new E("El código no es correcto.", 403); if (!f.s) throw new E("Falta tu firma."); }
    return mezcla("documentos", b.id, { fi: { [p]: { t: ya, h: a.hash || "", e: u.x.email || "", s: txt(f.s, 60000), ua: txt(f.ua, 160), m: a.m || "ok" } } });
  }
  if (b.c === "semanas" && V.val && typeof b.id === "string" && b.id.startsWith(l + "_")) {
    const s = await uno("semanas", b.id); if (!s) throw new E("Esa semana ya no está."); const t: O = {};
    for (const [id, x] of Object.entries(d.t || {}) as [string, O | null][]) { const v = s.t?.[id]; if (!v || !v.p || v.f > h || !x) throw new E("Ese turno no se puede cambiar desde el móvil."); const o: O = {}; for (const k of ["ri", "rx", "i", "x"]) if (k in x) { if ((x[k] !== null || k === "i" || k === "x") && !(Number.isInteger(x[k]) && x[k] >= 0 && x[k] <= 2880)) throw new E("Hora no válida."); o[k] = x[k]; } if ("v" in x) { o.v = x.v ? 1 : 0; o.vb = "p:" + p; o.va = ya; } t[id] = o; }
    return mezcla("semanas", b.id, { t });
  }
  if (b.c === "actividad") { const ev: O = {}; for (const [id, x] of Object.entries(d.ev || {}).slice(0, 3) as [string, O][]) if (idOk(id)) ev[id] = { t: ya, x: txt(x.x, 200), l, by: "p:" + p }; return mezcla("actividad", h, { f: h, ev }); }
  throw new E("No tienes permiso para eso.", 403);
}
async function fichero(u: Q, aid: string) {
  let ok = false;
  if (u.V.nom) ok = (await lista("nominas")).some((r) => r.d.p === u.p && r.d.aid === aid);
  if (!ok && u.V.doc) ok = (await lista("documentos")).some((r) => r.d.aid === aid && (r.d.para || []).includes(u.p));
  if (!ok && u.V.val) ok = !!(await q(sb.from("docs").select("id").eq("c", "fotos").eq("d->>aid", aid).eq("d->>l", u.l).limit(1)))?.length;
  if (!ok) throw new E("Ese archivo no es tuyo.", 403);
  return (await q(sb.storage.from("ficheros").createSignedUrl(aid, 300))).signedUrl;
}
async function tableta(code: unknown, ip: string) {
  const k = txt(code, 40).toUpperCase().replace(/[^A-Z0-9]/g, ""), cfg = await uno("cfg", "main") || {}, t = cfg.tabs?.[k];
  if (!t || t.baja) { await freno("t:" + ip, 20); throw new E("Ese identificador no existe o se ha eliminado.", 401); }
  return { k, l: t.l as string, t, cfg };
}
// qué aparato usa cada identificador, cuándo se le vio por última vez y desde dónde
async function visto(k: string, b: O, ip: string) {
  if (!idOk(b.dev)) return; const n = (x: unknown, m: number) => typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= m, g = b.geo && n(b.geo.lat, 90) && n(b.geo.lon, 180) ? { lat: b.geo.lat, lon: b.geo.lon, prec: Math.min(1e6, Math.round(Number(b.geo.prec) || 0)) } : {};
  const o = { ap: txt(b.ap, 60), ip: txt(ip, 60), visto: new Date().toISOString(), ...(b.nueva ? { desde: new Date().toISOString() } : {}), fuera: null, ...g }, ya = await q(sb.from("tabletas").select("dev").eq("k", k).eq("dev", b.dev).maybeSingle());
  if (ya) await q(sb.from("tabletas").update(o).eq("k", k).eq("dev", b.dev)); else { const { count } = await sb.from("tabletas").select("dev", { count: "exact", head: true }).eq("k", k); if ((count ?? 0) < 50) await sb.from("tabletas").insert({ k, dev: b.dev, ...o }); }
}
async function tabDatos(T: Awaited<ReturnType<typeof tableta>>) {
  const h = mad().f, { P } = await plantilla(), per: Record<string, O> = {}, out: O[] = [{ c: "cfg", id: "main", d: { ...cfgMin(T.cfg), mov: {}, tabs: { [T.k]: T.t } } }];
  for (const p in P) if (con(P[p], h)?.l === T.l) per[p] = mini(P[p]);
  if (T.cfg.prueba?.on) out[0].d.prueba = { on: 1 };
  const [a, b] = [mon(add(h, -1)), mon(h)];
  for (const r of await semanas("semanas", a, b)) if (r.d.l === T.l) { const t: O = {}; for (const id in r.d.t || {}) { const x = r.d.t[id]; if (x?.p && (x.f === h || x.f === add(h, -1))) { t[id] = { p: x.p, f: x.f, i: x.i, x: x.x, e: x.e }; if (!per[x.p] && P[x.p]) per[x.p] = mini(P[x.p]); } } out.push({ c: "semanas", id: r.id, d: { l: T.l, lun: r.d.lun, pub: 1, t } }); }
  for (const r of await semanas("fichajes", a, b)) { const ev: O = {}; for (const id in r.d.ev || {}) { const e = r.d.ev[id]; if (e && per[e.p] && (e.f === h || e.f === add(h, -1))) ev[id] = { p: e.p, f: e.f, m: e.m, k: e.k, anu: e.anu, t: e.t }; } out.push({ c: "fichajes", id: r.id, d: { l: r.d.l, lun: r.d.lun, ev } }); }
  out.push({ c: "plantilla", id: T.l, d: { p: per } }); return { docs: out };
}
async function tabPersona(T: Awaited<ReturnType<typeof tableta>>, p: string, pin: unknown) {
  const { P } = await plantilla(), h = mad().f, x = P[p]; let ok = con(x, h)?.l === T.l;
  if (!ok) ok = (await semanas("semanas", mon(add(h, -1)), mon(h))).some((r) => r.d.l === T.l && Object.values(r.d.t || {}).some((t: any) => t?.p === p && (t.f === h || t.f === add(h, -1))));
  if (!ok) throw new E("Esa persona no trabaja hoy en este local.", 403); if (T.cfg.prueba?.on && /^\d{4}$/.test(T.cfg.prueba.pin || "") && String(pin) === T.cfg.prueba.pin) return true; await pinDe(p, x, pin); return false;
}
async function ficha(T: Awaited<ReturnType<typeof tableta>>, b: O) {
  const pru = await tabPersona(T, b.p, b.pin); if (!idOk(b.id) || !["in", "out"].includes(b.k)) throw new E("Fichaje no válido.");
  const n = mad(), ay = add(n.f, -1), E0: O[] = [];
  for (const r of await semanas("fichajes", mon(ay), mon(n.f))) for (const id in r.d.ev || {}) { const e = r.d.ev[id]; if (e && !e.anu && e.p === b.p && (e.f === n.f || e.f === ay)) E0.push(e); }
  const orden = (f: string) => E0.filter((e) => e.f === f).sort((x, y) => x.m - y.m).at(-1)?.k, hoyK = orden(n.f), ayIn = E0.filter((e) => e.f === ay && e.k === "in").sort((x, y) => x.m - y.m).at(-1)?.m,
    ayK = ayIn != null && n.m + 1440 - ayIn > 960 ? "out" : orden(ay); // más de 16 horas: es una salida olvidada, no un turno abierto
  let f = n.f, m = n.m; const dentroHoy = hoyK && hoyK !== "out", dentroAy = !hoyK && ayK && ayK !== "out";
  if (b.k === "in" && (dentroHoy || dentroAy)) throw new E("Ya habías fichado la entrada.", 409);
  if (b.k === "out") { if (dentroAy) { f = ay; m += 1440; } else if (!dentroHoy) throw new E("No hay una entrada abierta.", 409); }
  const fi = typeof b.fi === "string" && /^[ML0-9 .-]{10,3000}$/.test(b.fi) ? b.fi : ""; if (!fi) throw new E("Falta tu firma.");
  const ev: O = { p: b.p, f, m, k: b.k, t: new Date().toISOString(), by: "", l: T.l, d: "tableta", tb: T.k, fi, ...(pru ? { pr: 1 } : {}) };
  const modo = T.cfg.foto?.modo || "todas"; let mal = false;
  if (typeof b.foto === "string" && b.foto.length < 6e5) { try { const B = Uint8Array.from(atob(b.foto), (c) => c.charCodeAt(0)); if (B[0] !== 0xff || B[1] !== 0xd8) throw 0; const aid = crypto.randomUUID(); await q(sb.storage.from("ficheros").upload(aid, B, { contentType: "image/jpeg" })); await mezcla("fotos", b.id, { p: b.p, l: T.l, f, aid, t: ev.t }); ev.fo = aid; } catch { mal = true; } } else if (b.sf || modo === "todas") mal = true;
  if (mal) ev.sf = 1;
  await mezcla("fichajes", T.l + "_" + mon(f), { l: T.l, lun: mon(f), ev: { [b.id]: ev } });
  // fotos de más de 30 días, fuera
  const v = await q(sb.from("docs").select("id,d").eq("c", "fotos").lt("d->>f", add(n.f, -29)).limit(50)); if (v.length) { await q(sb.storage.from("ficheros").remove(v.map((r: O) => r.d.aid).filter(Boolean))); await q(sb.from("docs").delete().eq("c", "fotos").in("id", v.map((r: O) => r.id))); }
  return { f, m, l: T.l, lun: mon(f) };
}
Deno.serve(async (r) => {
  if (r.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const R = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  try {
    const b: O = await r.json(), ip = (r.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
    switch (b.a) {
      case "entra": {
        const em = txt(b.email, 120).trim().toLowerCase(); if (!em || !/^\d{4}$/.test(String(b.pin))) throw new E("Escribe tu correo y tu PIN de 4 cifras."); await freno("i:" + ip, 40); await freno("e:" + em, 5);
        const { P } = await plantilla(), h = mad().f, p = Object.keys(P).find((k) => (P[k].email || "").trim().toLowerCase() === em && P[k].pin && String(P[k].pin) === String(b.pin) && con(P[k], h)); if (!p) throw new E("El correo o el PIN no son correctos.", 403);
        await limpia("e:" + em); const tk = await sesion(p, 60); return R({ tk, p });
      }
      case "sale": if (typeof b.tk === "string") await q(sb.from("sesiones").delete().eq("h", await hex(b.tk))); return R({});
      case "datos": return R(await datos(await quien(b.tk)));
      case "guarda": await guarda(await quien(b.tk), b); return R({});
      case "fichero": return R({ url: await fichero(await quien(b.tk), txt(b.aid, 60)) });
      case "comolista": { await jefe(b.jwt); const cfg = await uno("cfg", "main") || {}; if (!cfg.prueba?.on) throw new E("El modo pruebas está apagado. Actívalo en el panel, en Tableta de fichaje.", 403); return R({ lista: gente((await plantilla()).P, cfg, mad().f) }); }
      case "como": { let adm: string; if (b.tk) { const u = await quien(b.tk); if (!u.adm) throw new E("No tienes permiso para eso.", 403); adm = u.adm; } else adm = (await jefe(b.jwt)).id; const cfg = await uno("cfg", "main") || {}, p = txt(b.p, 40); if (!cfg.prueba?.on || !con((await plantilla()).P[p], mad().f)) throw new E("No se puede entrar como esa persona.", 403); const tk = await sesion(p, 1, adm); if (b.tk) await q(sb.from("sesiones").delete().eq("h", await hex(b.tk))); return R({ tk, p }); }
      case "usuarios": await jefe(b.jwt); return R({ lista: await q(sb.rpc("admin_lista")) });
      case "usuariopon": { await jefe(b.jwt); const em = txt(b.email, 120).trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) throw new E("Ese correo no es válido."); await cuenta(em, txt(b.nombre, 80).trim(), claveOk(b.clave)); return R({}); }
      case "usuarioquita": { const yo = await jefe(b.jwt), em = txt(b.email, 120).trim().toLowerCase(); if (em === yo.email?.toLowerCase()) throw new E("No puedes quitarte a ti mismo."); const id = await q(sb.rpc("usuario_id", { p_email: em })); await q(sb.rpc("admin_quita", { p_email: em })); if (id) await sb.auth.admin.deleteUser(id); return R({}); }
      case "altaver": { const v = await invita(b.v, ip); return R({ email: v.email, nombre: v.nombre }); }
      case "alta": { const v = await invita(b.v, ip), cl = claveOk(b.clave); await cuenta(v.email, v.nombre, cl); await q(sb.from("invitaciones").delete().eq("h", v.h)); return R({ email: v.email }); }
      case "tab": { const T = await tableta(b.code, ip); await visto(T.k, b, ip); return R(await tabDatos(T)); }
      case "tabfuera": { const T = await tableta(b.code, ip); if (idOk(b.dev)) await q(sb.from("tabletas").update({ fuera: new Date().toISOString() }).eq("k", T.k).eq("dev", b.dev)); return R({}); }
      case "tabpin": await tabPersona(await tableta(b.code, ip), txt(b.p, 40), b.pin); return R({});
      case "tabficha": return R(await ficha(await tableta(b.code, ip), b));
    }
    throw new E("Petición no válida.");
  } catch (e) { if (e instanceof E) return R({ error: e.message }, e.s); console.error(String(e)); return R({ error: "No se ha podido completar." }, 500); }
});

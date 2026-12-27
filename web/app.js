// The page around the Blood core: input, camera, screens and what is remembered between visits.
"use strict";

const $ = (id) => document.getElementById(id);
const DT = 1 / 120, HOLD = 0x7fff;
const PRESS = { left: 1, right: 2, jump: 4, slide: 8 };
const [PHASE, D, SPEED, X, Y, BURN, DROPS, IN_SUN, BAT, COFFIN, PARASOL, AFTER, MINUTES, MIST, FLOOR, COMING] = Array(16).keys();
const EVENTS = { turn: 1, jump: 2, slide: 4, land: 8, drop: 16, crash: 32, bump: 64, power: 128, ash: 256, coffin: 512 };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const memory = { get(k) { try { return JSON.parse(localStorage.getItem("dawn-dash." + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem("dawn-dash." + k, JSON.stringify(v)); } catch { /* private window */ } } };
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const clock = (min) => { const m = 300 + Math.floor(min), h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")}`; };
const half = (min) => (Math.floor((300 + min) / 60) % 24 < 12 ? "AM" : "PM");

async function start() {
  const bytes = window.DAWN_DASH_WASM ? Uint8Array.from(atob(window.DAWN_DASH_WASM), (c) => c.charCodeAt(0)) : await (await fetch("dawn-dash.wasm")).arrayBuffer();
  const core = (await WebAssembly.instantiate(bytes, {})).instance.exports; core.__wasm_call_ctors?.();
  const game = core.dd_create(), room = SHAPES * MOST_OF_A_SHAPE * NUMBERS, list = core.blood_alloc(room * 4, 16) >>> 0, counts = core.blood_alloc(SHAPES * 4, 16) >>> 0;
  const get = (what) => core.dd_get(game, what);
  const painter = new Painter($("view")), band = new Band(); band.mute(!!memory.get("muted"));

  let screen = "title", day = today(), queue = [], owed = 0, last = 0, clockTime = 0, shake = 0, flash = 0, robot = false, hour = 0, camera = null, sunUp = 0, slow = 0, frames = 0;
  const best = () => { const b = memory.get("best"); return b && b.day === day ? b : null; };
  const show = (name) => { screen = name; document.body.dataset.screen = name; };

  function title() { day = today(); core.dd_begin(game, day); hour = 0; camera = null; show("title"); const b = best(); $("bestToday").textContent = b ? `Your best today: ${clock(b.minutes)} ${half(b.minutes)}` : "Everyone runs the same street today."; }
  function play() { band.wake(); band.play("click"); day = today(); core.dd_begin(game, day); core.dd_go(game); queue = []; owed = 0; hour = 0; shake = flash = 0; show("run"); document.activeElement?.blur?.(); }
  function pause(on) { if (on && screen === "run") show("pause"); else if (!on && screen === "pause") { band.wake(); show("run"); } }
  function over() {
    const minutes = get(MINUTES), drops = get(DROPS), was = best(), first = !was, better = first || minutes > was.minutes; if (better) memory.set("best", { day, minutes, drops });
    if (minutes > 6) memory.set("learned", true);
    $("until").textContent = clock(minutes); $("untilHalf").textContent = half(minutes); $("tally").textContent = `${Math.floor(get(D))} metres · ${drops} drops of blood`;
    $("verdict").textContent = better && !first ? "Your best today!" : first ? "That is the time to beat." : `Your best today is ${clock(was.minutes)} ${half(was.minutes)}.`; $("share").textContent = "Share"; show("over");
  }
  async function share() {
    const m = get(MINUTES), link = /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? "\n" + location.href.split(/[?#]/)[0] : "";
    const text = `🧛 I outran the sun until ${clock(m)} ${half(m)} in Dawn Dash.\n🩸 ${get(DROPS)} drops. Same street for everyone today. Can you beat me?${link}`;
    try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $("share").textContent = "Copied"; } } catch (e) { if (e.name !== "AbortError") $("share").textContent = "Could not copy"; }
  }

  const press = (name) => { if (screen === "run" && get(PHASE) === 1) queue.push(PRESS[name]); };
  const KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", Space: "jump", ArrowDown: "slide", KeyS: "slide" };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = KEYS[e.code]; if (k && screen === "run") e.preventDefault(); if (e.repeat) return;
    if (e.code === "KeyM") return sound(); if (e.code === "Escape" || e.code === "KeyP") return pause(screen === "run");
    if (screen === "run") { if (k) press(k); } else if ((e.code === "Space" || e.code === "Enter") && e.target.tagName !== "BUTTON") { e.preventDefault(); screen === "pause" ? pause(false) : (screen === "title" || get(AFTER) > 1.6) && play(); }
  });
  let touch = null; const view = $("view");
  view.addEventListener("pointerdown", (e) => { touch = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener("pointermove", (e) => { // a swipe counts as soon as it is one, and one finger can do several
    if (!touch || e.pointerId !== touch.id) return; const dx = e.clientX - touch.x, dy = e.clientY - touch.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "slide" : "jump"); touch.x = e.clientX; touch.y = e.clientY;
  });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { touch = null; });
  const sound = () => { band.mute(!band.muted); memory.set("muted", band.muted); $("sound").setAttribute("aria-pressed", !band.muted); $("sound").title = band.muted ? "Sound is off (M)" : "Sound is on (M)"; };
  $("play").onclick = $("again").onclick = play; $("share").onclick = share; $("resume").onclick = () => pause(false); $("pause").onclick = () => pause(true); $("home").onclick = title; $("sound").onclick = sound; $("sound").setAttribute("aria-pressed", !band.muted);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(true); }); addEventListener("blur", () => { if (!robot) pause(true); });

  function advance(dt) {
    owed = Math.min(owed + dt, .12); let steps = Math.floor(owed / DT); owed -= steps * DT; let ev = 0;
    while (steps > 0) { const p = robot ? core.dd_pilot(game) : queue.shift() || 0, n = robot || queue.length ? 1 : steps; ev |= core.dd_step(game, p, n); steps -= n; }
    if (screen !== "run") return; for (const k in EVENTS) if (ev & EVENTS[k]) band.play(k);
    if (ev & EVENTS.crash) { shake = 1; flash = .35; navigator.vibrate?.(60); } if (ev & EVENTS.coffin) { shake = .8; flash = .2; navigator.vibrate?.(40); } if (ev & EVENTS.bump) shake = Math.max(shake, .45); if (ev & EVENTS.ash) { shake = 1; flash = .8; navigator.vibrate?.([40, 40, 120]); }
    if (get(PHASE) === 2 && get(AFTER) > 1.5) over();
  }
  function hud() {
    const m = get(MINUTES); $("clock").textContent = clock(m); $("clockHalf").textContent = half(m); $("drops").textContent = get(DROPS); const b = get(BURN); $("burn").style.transform = `scaleX(${b})`; $("burnBox").classList.toggle("hot", b > .6 || get(IN_SUN) > 0);
    const h = Math.floor(m / 10); if (h > hour) { hour = h; band.play("chime"); const c = $("clockBox"); c.classList.remove("ding"); void c.offsetWidth; c.classList.add("ding"); }
    for (const [id, k] of [["pBat", BAT], ["pCoffin", COFFIN], ["pParasol", PARASOL]]) { const v = get(k); $(id).hidden = v <= 0; $(id).style.setProperty("--left", v); }
    const touchy = matchMedia("(pointer: coarse)").matches, say = ["", touchy ? "Swipe up to jump" : "↑ to jump", touchy ? "Swipe down to slide" : "↓ to slide", "Sunlight burns. Get into the shade!", touchy ? "Swipe to change lanes" : "← → to change lanes"];
    const lesson = memory.get("learned") || get(PHASE) !== 1 || get(D) > 330 ? "" : say[get(COMING)] || ""; if ($("hint").textContent !== lesson) $("hint").textContent = lesson;
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000 || 0, .1); last = now; if (frames !== HOLD) requestAnimationFrame(frame);
    // A machine that cannot keep up gets fewer pixels, not fewer frames.
    if (dt > 0 && screen === "run") { slow += ((dt > .0225) - .25) * .02; slow = clamp(slow, 0, 1.2); if (slow > 1 && painter.scale > .5) { painter.scale -= .15; slow = 0; } }
    render(dt);
  }
  function render(dt) {
    if (screen !== "pause") { clockTime += dt; advance(dt); }
    const phase = get(PHASE), x = get(X), y = get(Y), m = get(MINUTES), wide = innerWidth / innerHeight, dying = phase === 2, a = get(AFTER);
    const dawn = clamp(Math.pow(m / 72, .85), 0, 1); shake = Math.max(0, shake - dt * 1.9); flash = Math.max(0, flash - dt * 2.4);
    let want; const fov = wide > 1 ? 1.02 : clamp(1.02 + (1 - wide) * .62, 1.02, 1.36), sway = Math.sin(clockTime * .4) * .12;
    if (phase === 0) want = wide > 1 ? { eye: [1.25 + sway, 1.0, -3.1], at: [1.05, 1.18, 0], fov: .86 } : { eye: [.5 + sway, 1.0, -4.3], at: [0, 1.75, 0], fov: 1.05 };
    else if (dying) want = { eye: [x + 1.0, y + .85, -3.6], at: [x + (wide > 1 ? 1.0 : 0), y + (wide > 1 ? .8 : 1.15), .5], fov: wide > 1 ? .9 : 1.1 };
    else { const up = y * .72 + get(FLOOR) * .12, s = get(SPEED); want = { eye: [x * .66, 3.25 + up, 5.15 + (s - 12) * .03], at: [x * .76, 1.45 + up * .92, -7], fov: fov + (s - 12) * .006 }; }
    if (!camera) camera = structuredClone(want); const k = 1 - Math.exp(-dt * (phase === 1 ? (camera.ready ? 13 : 3.4) : dying ? 3.2 : 5)); for (const p of ["eye", "at"]) for (let i = 0; i < 3; i++) camera[p][i] += (want[p][i] - camera[p][i]) * k; camera.fov += (want.fov - camera.fov) * k;
    if (phase === 1 && Math.abs(camera.eye[2] - want.eye[2]) < .5) camera.ready = true; if (phase !== 1) camera.ready = false;
    const j = calm.matches ? 0 : shake * shake * .22, eye = camera.eye.map((v, i) => v + j * Math.sin(clockTime * [61, 73, 0][i])), roll = j * .12 * Math.sin(clockTime * 57);
    sunUp += ((dying ? clamp(-.02 + a * .10, -.02, .17) : phase === 0 ? .015 : -.02) - sunUp) * Math.min(1, dt * 3 + (dt === 0));
    const n = core.dd_scene(game, list, room, counts, SHAPES), heap = core.memory.buffer;
    painter.paint(new Float32Array(heap, list, n), new Uint32Array(heap, counts, SHAPES), { eye, at: camera.at, roll, fov: camera.fov }, { dawn: phase === 0 ? .30 : dying ? Math.max(dawn, clamp(a * .5, 0, .75)) : dawn, time: clockTime, dist: get(D), burn: dying ? Math.max(0, 1 - a) : get(BURN), flash: calm.matches ? 0 : flash, heat: get(IN_SUN), sunUp, curl: phase === 1 ? Math.sin(get(D) * .0045) * .0007 : 0 });
    if (screen === "run") hud(); band.tick({ on: screen === "run" && phase === 1, sun: screen === "run" && get(IN_SUN) > 0 && phase === 1, speed: clamp((get(SPEED) - 12) / 14, 0, 1), dawn, flying: get(BAT) > 0 });
  }
  title(); requestAnimationFrame(frame);
  // For the tests and the film: stop the clock and step by hand, or let the pilot run.
  window.dawnDash = { get, press, play, title, robot: (on) => { robot = on; }, begin: (seed) => { core.dd_begin(game, seed); core.dd_go(game); show("run"); }, hold: () => { frames = HOLD; }, advance: (s) => { for (let t = 0; t < s - 1e-6; t += 1 / 60) render(1 / 60); } };
}
start().catch((e) => { document.body.dataset.screen = "broken"; $("broken").textContent = e.message; console.error(e); });

import { autoForm, chapters, dna } from "./omnitrix";
import { finishes, personal, options } from "./finish";
import { signature } from "./powers";
import { beats, labels } from "./clash";
import { weaponState } from "./weaponState";
import { arsenal, tactics } from "./techniques";
import { ease, score, actionAt, reactionAt, type Strike } from "./motion";
import { matchup, profiles } from "./affinity";
import { faction, factions, hero } from "./cast";
import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "./style.css";
import {
  createIcons,
  Search,
  Plus,
  Minus,
  ChevronDown,
  Music,
  Volume2,
  VolumeX,
  CircleHelp,
  Trash2,
  Dices,
  Swords,
  Mouse,
  Move,
  Scan,
  RotateCcw,
  X,
  Users,
  Pause,
  Play,
  SkipBack,
  ArrowLeft,
  Check,
  Maximize,
  Minimize,
  Zap,
  Skull,
  SlidersHorizontal,
  Camera,
  Download,
  Clapperboard,
  Crosshair,
} from "lucide";
import { battlefield } from "./view";
import {
  type Armies,
  hz,
  stride,
  type Replay,
  formation,
  types,
  sum,
  cap,
} from "./battle.ts";
import { maps } from "./terrain";
import {
  mix,
  musicOn,
  toggleMusic,
  sfx,
  toggle,
  unlock,
  soundOn,
} from "./audio";
const icons = {
  Search,
  Plus,
  Minus,
  ChevronDown,
  Music,
  Volume2,
  VolumeX,
  CircleHelp,
  Trash2,
  Dices,
  Swords,
  Mouse,
  Move,
  Scan,
  RotateCcw,
  X,
  Users,
  Pause,
  Play,
  SkipBack,
  ArrowLeft,
  Check,
  Maximize,
  Minimize,
  Zap,
  Skull,
  SlidersHorizontal,
  Camera,
  Download,
  Clapperboard,
  Crosshair,
};
function refresh() {
  createIcons({ icons });
}
const $ = <E extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<E>(s)!;
const modal = $<HTMLDialogElement>("#modal");
const names = ["Blue", "Red"];
const icon = (key: string) => '<i data-lucide="' + key + '"></i>';
const btn = (cmd: string, key: string, label: string) =>
  `<button class="icon" data-cmd="${cmd}" title="${label}" aria-label="${label}">${icon(key)}</button>`;
const shield = (s: number) =>
  `<svg class="shield" viewBox="0 0 32 38"><path d="M2 6 16 1l14 5v11q0 12-14 20Q2 29 2 17Z" fill="${s ? "#ef4245" : "#327dff"}" stroke="${s ? "#ff8984" : "#8abaff"}" stroke-width="1.6"/><path d="M16 3l12 4v10q0 10-12 17" fill="#0002"/><path d="m8 11 8 5 8-5v4l-8 5-8-5zm0 7 8 5 8-5v4l-8 5-8-5z" fill="white"/></svg>`;
const defaults = [
  [0, 2, 3, 4],
  [15, 2, 8, 10],
];
let preset: { order: number[][]; armies: number[][] } | undefined;
let order = defaults.map((row) => [...row]);
const armies: Armies = [0, 1].map((s) =>
  types.map((_, k) => [12, 6, 3, 1][order[s].indexOf(k)] || 0),
) as Armies;
const query = new URLSearchParams(location.search);
const given = query.get("seed") ?? "";
let openingSeed =
  /^\d{1,10}$/.test(given) && Number(given) < 4294967296
    ? Number(given)
    : undefined;
let map = Math.max(
    0,
    maps.findIndex((m) => m.toLowerCase() === query.get("map")),
  ),
  side = 0,
  units = deployment(),
  replay: Replay | undefined,
  time = 0,
  playing = false,
  speed = 1,
  busy = false,
  idle = 0,
  previous = performance.now(),
  mobileTeam = -1;
const view = battlefield($<HTMLCanvasElement>("#field"), map);
const field = $<HTMLCanvasElement>("#field");
const modes = ["Performance", "High", "Ultra", "Cinematic"];
function graphics() {
  if (replay) play(false);
  const quality = view.quality();
  show(
    "Graphics",
    `<section class="optics">
    <div class="viewport"><canvas id="sample" width="740" height="390"></canvas><span id="pipeline"></span></div>
    <div class="grades">${modes.map((name, i) => `<button data-cmd="grade ${i}" aria-pressed="${quality === i}" ${!view.hdr && i ? "disabled" : ""}>${name}</button>`).join("")}</div>
    <p id="setting"></p>
    <div class="lighting"><span>Lighting</span><button data-cmd="light day" aria-pressed="${!view.dusk.value}">Daylight</button><button data-cmd="light dusk" aria-pressed="${!!view.dusk.value}">Dusk</button></div>
    ${
      view.hdr
        ? `<div class="adjust"><label>Exposure<select id="exposure" aria-label="Exposure">${[-1, -0.5, 0, 0.5, 1].map((v) => `<option value="${v}" ${view.stops.value === v ? "selected" : ""}>${v > 0 ? "+" : ""}${v} EV</option>`).join("")}</select></label>
    <label>Depth of field<select id="aperture" aria-label="Depth of field">${["Off", "Natural", "Shallow"].map((name, i) => `<option value="${i}" ${view.aperture.value === i ? "selected" : ""}>${name}</option>`).join("")}</select></label></div>`
        : ""
    }
    <footer><button data-cmd="close">Done</button>${replay ? `<button data-cmd="photo" class="gold">${icon("camera")} Capture frame</button>` : "<small>Start a battle to capture a still</small>"}</footer></section>`,
  );
  if (view.hdr) {
    $<HTMLSelectElement>("#exposure").onchange = (e) => {
      view.stops.value = Number((e.target as HTMLSelectElement).value);
    };
    $<HTMLSelectElement>("#aperture").onchange = (e) => {
      view.aperture.value = Number((e.target as HTMLSelectElement).value);
    };
  }
  describeQuality();
}
function describeQuality() {
  const q = view.quality();
  $("#setting").textContent = [
    "Lightest load. Lower shadow resolution and fewer plants.",
    "Volumetric light, color bounce and medium shadows.",
    "Denser vegetation, detailed shadows and reflections on ice.",
    "Highest shadow and atmosphere detail. Best for slow motion and photos.",
  ][q];
  modal
    .querySelectorAll(".grades button")
    .forEach((b, i) => b.setAttribute("aria-pressed", String(i === q)));
}
function photo() {
  if (!replay || busy) return;
  play(false);
  show("Photo mode", '<p id="progress">Rendering eight samples…</p>');
  const progress = $("#progress");
  requestAnimationFrame(() =>
    requestAnimationFrame(async () => {
      if (!modal.open || !progress.isConnected) return;
      try {
        const canvas = view.capture();
        const blob = await new Promise<Blob | null>((done) =>
          canvas.toBlob(done, "image/png"),
        );
        if (!blob) throw Error("PNG unavailable");
        if (!modal.open || !progress.isConnected) return;
        const link = URL.createObjectURL(blob);
        modal.addEventListener("close", () => URL.revokeObjectURL(link), {
          once: true,
        });
        progress.outerHTML = `<img class="still" alt="Captured battle" src="${link}"><footer><span>${canvas.width} × ${canvas.height}</span><a class="gold save" download="War-${maps[map]}-${time.toFixed(2)}s.png" href="${link}">${icon("download")} Save PNG</a></footer>`;
        refresh();
      } catch {
        progress.textContent =
          "Couldn’t capture the scene. Lower the graphics preset and try again.";
      }
    }),
  );
}
const art = (k: number, side: number) =>
  k >= 17 ? "/portraits/" + k + ".webp" : "/u" + k + "-" + side + ".webp";
function counterPick(k: number, enemy: number, slot = 0) {
  if (k !== 89) return k;
  return autoForm(
    { ...profiles[Math.max(0, enemy)], height: hero(enemy)?.height ?? 1.9 },
    slot,
  );
}
function deployment() {
  if (!armies.some((a) => a[89])) return formation(armies);
  const rows = armies.map((row, side) => {
    const picks = row.slice();
    const threat = armies[1 - side].reduce(
      (best, n, j) =>
        n && (best < 0 || types[j].power > types[best].power) ? j : best,
      -1,
    );
    for (let i = 0; i < row[89]; i++) picks[counterPick(89, threat, i)]++;
    picks[89] = 0;
    return picks;
  }) as Armies;
  return formation(rows);
}
function panel(s: number) {
  return `<section id="army${s}" class="army team${s} ${mobileTeam === s ? "open" : ""}">
 <div class="team-head">${shield(s)}<h2>${names[s]} Army</h2><span class="total">${icon("users")}<b id="count${s}">${sum(armies[s])}</b></span><span class="small">${btn("close-team", "x", "Close army")}</span></div>
 <div class="rows">${
   order[s]
     .map(
       (k) => `<div class="unit" title="${types[k].role}">
 <img src="${art(k, s)}" alt=""><span>${types[k].name}</span>
 <div class="stepper">${btn("minus " + s + " " + k, armies[s][k] ? "minus" : "x", "Decrease " + names[s] + " " + types[k].name)}
 <input aria-label="${names[s]} ${types[k].name} quantity" type="number" min="0" max="100" inputmode="numeric" data-side="${s}" data-kind="${k}" value="${armies[s][k]}">
 ${btn("plus " + s + " " + k, "plus", "Increase " + names[s] + " " + types[k].name)}</div></div>`,
     )
     .join("") || "<p>Choose a unit or roll the dice.</p>"
 }</div>
 <div class="panel-foot"><button class="add" data-cmd="add ${s}">${icon("plus")} Add unit</button>${btn("random " + s, "dices", "Randomize " + names[s] + " army")}${btn("clear " + s, "trash-2", "Clear " + names[s] + " army")}</div>
 </section>`;
}
function setup() {
  return `<button id="map" data-cmd="maps"><img src="/map${map}.webp" alt="">${maps[map]}${icon("chevron-down")}</button>
 <div id="panels">${panel(0)}${panel(1)}</div>
 <div class="bottom">
 <div id="versus"><button id="showdown" data-cmd="showdown">${preset ? icon("rotate-ccw") + " Restore armies" : matchLabel(featured)}</button><button id="matches" data-cmd="arena">Matchups${icon("chevron-down")}</button></div>
 <div id="launch">${[0, 1].map((s) => `<button class="small team${s}" data-cmd="team ${s}" aria-label="Edit ${names[s]} army">${shield(s)}<b id="mobile${s}">${sum(armies[s])}</b></button>`).join("")}
 <button id="start" class="gold" data-cmd="start">${icon("swords")}Start War</button></div>
 <div id="tips"><span>${icon("mouse")}Drag to orbit</span><span>${icon("move")}Right drag to pan</span><span>${icon("scan")}Scroll to zoom</span></div>
 </div>`;
}
const clock = (v: number) =>
  Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0");
function playback() {
  return `<div id="jumps">${finishList.length ? '<button id="finisher" data-cmd="finisher" title="Jump to next finisher (X)" aria-label="Next finisher">' + icon("skull") + "<span>Next finisher</span></button>" : ""}${plays.length ? '<button id="next-move" data-cmd="next-move" title="Jump to next move (K)" aria-label="Next move">' + icon("zap") + "<span>Next move</span></button>" : ""}${combos.length ? '<button id="combo" data-cmd="combo" aria-label="Next combo" title="Jump to next combo (J)">' + icon("swords") + "<span>Next combo</span></button>" : ""}${impacts.length ? '<button id="impact" data-cmd="impact" title="Jump to next impact (I)" aria-label="Next impact">' + icon("zap") + "<span>Next impact</span></button>" : ""}</div><div id="highlight" hidden></div><div id="score">${shield(0)}<b id="left"></b><span>VS</span><b id="right"></b>${shield(1)}</div>
 <aside id="tracked" hidden><button id="inspect" data-cmd="inspect" title="Inspect fighter up close (V)" aria-label="Inspect fighter up close"><img alt=""></button><div><b></b><span></span><meter min="0" max="1"></meter></div>${btn("home", "x", "Stop following")}</aside>
 <div id="outcome" hidden><h2></h2><div></div>${finishList.length ? '<button id="last-finish" data-cmd="last-finish">' + icon("skull") + "Last finisher · 0.5×</button>" : ""}<button data-cmd="again">${icon("rotate-ccw")}Replay</button><button class="gold" data-cmd="edit">New war</button></div>
 <div id="player"><button id="edit" data-cmd="edit">${icon("arrow-left")}Setup</button>${btn("cinema", "clapperboard", "Cinematic camera (C)")}${btn("focus", "crosshair", "Follow a fighter (F)")}${btn("again", "skip-back", "Restart replay")}${btn("play", playing ? "pause" : "play", "Play or pause")}<time id="now"></time><input aria-label="Battle timeline" type="range" min="0" max="${replay!.duration}" step=".001" value="0"><time>${clock(replay!.duration)}</time><select title="Playback speed" aria-label="Playback speed">${[0.1, 0.25, 0.5, 1, 1.5, 2, 4, 8].map((v) => `<option value="${v}" ${v === speed ? "selected" : ""}>${v}×</option>`).join("")}</select></div>`;
}
function paint() {
  $("#ui").innerHTML =
    `<div class="logo">WAR</div><div id="tools">${btn("graphics", "sliders-horizontal", "Graphics and photo mode (G)")}${btn("home", "rotate-ccw", "Reset camera (R)")}${btn("music", "music", "Toggle music")}${btn("sound", soundOn() ? "volume-2" : "volume-x", "Toggle sound")}${btn("help", "circle-help", "How to play")}${document.fullscreenEnabled ? btn("full", document.fullscreenElement ? "minimize" : "maximize", "Toggle fullscreen") : ""}</div>` +
    (replay ? playback() : setup());
  audioButtons();
  if (!replay) validate();
}
function validate() {
  const b = $<HTMLButtonElement>("#start");
  b.disabled = busy || !armies.every((a) => sum(a) > 0);
  b.title = b.disabled ? "Add units to both armies" : "Start War";
  if (busy) {
    b.innerText = "Preparing…";
    document
      .querySelectorAll<HTMLInputElement>(".stepper input")
      .forEach((el) => (el.disabled = true));
  }
}
function update(s: number, replace = true) {
  if (replace) {
    const offset = $("#army" + s + " .rows").scrollTop;
    $("#army" + s).outerHTML = panel(s);
    $("#army" + s + " .rows").scrollTop = offset;
    refresh();
  }
  $("#count" + s).innerText = $("#mobile" + s).innerText = String(
    sum(armies[s]),
  );
  units = deployment();
  view.arrange(units);
  validate();
}
function show(title: string, html: string) {
  modal.classList.remove("picker");
  modal.setAttribute("aria-labelledby", "dialogTitle");
  modal.innerHTML = `<header><h2 id="dialogTitle">${title}</h2>${btn("close", "x", "Close")}</header>${html}`;
  refresh();
  modal.showModal();
  modal.scrollTop = 0;
}

let category = -1,
  chapter = -1;
const chapterMembers = () =>
  members(category).filter(
    (k) => category !== 9 || chapter < 0 || dna(k)?.chapter === chapter,
  );
const members = (group: number) =>
  types.map((_, i) => i).filter((i) => group < 0 || faction(i) === group);
function library() {
  category = chapter = -1;
  show(
    names[side] + " Army",
    `
 <div class="filters"><nav aria-label="Unit factions">${["All", ...factions].map((name, j) => `<button data-cmd="filter ${j - 1}" aria-pressed="${j === 0}">${name}</button>`).join("")}</nav>
 <label>${icon("search")}<input id="search" type="search" autocomplete="off" aria-label="Search units and abilities" placeholder="Search units or powers"></label></div>
 <div class="roster-line"><b id="rosterCount" aria-live="polite"></b>
 <select id="era" aria-label="Ben 10 collection" hidden><option value="-1">All transformations</option>${chapters
   .slice(0, 15)
   .map((n, j) => `<option value="${j}">${n}</option>`)
   .join("")}</select>
 <span id="hint"></span></div><div class="library team${side}"></div>
 <footer><span id="capacity" role="status"></span><button id="squad" data-cmd="squad" hidden></button><button class="gold" data-cmd="close">Done</button></footer>`,
  );
  modal.classList.add("picker");
  cards();
}
// Open with a mix of collections. Keep the underlying formation and search order stable.
const spotlight = [89, 17, 37, 47, 57, 27, 67, 77, 87, 95];
function cards() {
  const box = $(".library");
  const query = $<HTMLInputElement>("#search").value.trim().toLowerCase();
  const indices = chapterMembers().filter((i) => {
    const u = types[i];
    return [
      u.name,
      u.role,
      hero(i)?.skill,
      factions[faction(i)],
      dna(i)?.id,
      dna(i) ? "ben 10 " + chapters[dna(i)!.chapter] : "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });
  $("#era").hidden = category !== 9;
  $("#rosterCount").textContent =
    indices.length + (indices.length === 1 ? " fighter" : " fighters");
  $("#hint").textContent =
    category === 10
      ? "Concept art · speculative abilities"
      : category === 9
        ? "Pick Ben for an automatic counter, or choose his form."
        : "Select a fighter to add or remove it.";
  if (category < 0 && !query)
    indices.splice(
      0,
      indices.length,
      ...spotlight,
      ...indices.filter((k) => !spotlight.includes(k)),
    );
  box.innerHTML =
    indices
      .map((k) => {
        const u = types[k],
          special = hero(k),
          on = armies[side][k] > 0;
        return `<button data-cmd="pick ${k}" aria-pressed="${on}" style="--energy:${special?.tint ?? "#ae975e"}">
    <div class="portrait ${k >= 17 && k <= 89 ? "cover" : k >= 90 ? "transform" : ""}"><img loading="lazy" decoding="async" src="${art(k, side)}" alt="">${on ? icon("check") : ""}<em>${dna(k) ? chapters[dna(k)!.chapter] : factions[faction(k)]}</em></div>
    <strong>${u.name}</strong><small>${k === 89 ? "AUTO · COUNTER PICK" : u.hp + " HP　" + u.power + " DMG"}</small>
    <span>${special ? `<b>${special.skill}</b> ` : ""}${k === 89 ? "The Omnitrix chooses a form to face the strongest enemy." : u.role}</span></button>`;
      })
      .join("") ||
    '<p class="empty">No matching units. Try a different name or ability.</p>';
  box.scrollTop = 0;
  refresh();
  updatePicker();
}
function updatePicker() {
  const query = $<HTMLInputElement>("#search").value.trim();
  $("#capacity").textContent = sum(armies[side]) + " / " + cap + " units";
  const squad = $<HTMLButtonElement>("#squad");
  squad.hidden = category < 1 || !!query || (category === 9 && chapter <= 0);
  const missing = chapterMembers().filter((i) => !armies[side][i]).length;
  squad.textContent = missing
    ? category === 9
      ? "Add collection"
      : "Add full team"
    : "Team added";
  squad.disabled = !missing;
}
function updateCard(k: number) {
  const card = $<HTMLButtonElement>(`.library [data-cmd="pick ${k}"]`);
  const picked = armies[side][k] > 0;
  card.setAttribute("aria-pressed", String(picked));
  const portrait = card.querySelector(".portrait")!;
  if (picked) {
    portrait.insertAdjacentHTML("beforeend", icon("check"));
    refresh();
  } else portrait.querySelector("svg")?.remove();
  updatePicker();
}
const battles = [
  ["invincible", 1, 2, 17, 27],
  ["avengers", 3, 4, 37, 47],
  ["league", 5, 6, 57, 67],
  ["titans", 1, 6, 18, 67],
  ["machines", 4, 5, 50, 63],
  ["mutants", 3, 2, 45, 28],
  ["galaxy", 7, 4, 77, 47],
  ["mercenaries", 8, 8, 87, 88],
  ["relay", 1, 6, 17, 67],
  ["guard", 3, 7, 37, 77],
  ["omnitrix", 9, 4, 90, 47],
] as const;
const deepLink = query.get("match");
const linked = battles.findIndex((v) => v[0] === deepLink);
let featured = linked >= 0 ? linked : 1;
function matchLabel(idx: number) {
  const [, l, r, a, b] = battles[idx];
  if (battles[idx][0] === "omnitrix")
    return `<img alt="" src="${art(a, 0)}">Original ten <b>VS</b> Avengers<img alt="" src="${art(b, 1)}">`;
  if (battles[idx][0] === "relay" || battles[idx][0] === "guard")
    return `<img alt="" src="${art(a, 0)}">${a === 17 ? "Aerial" : "Claws"} <b>2 VS 2</b> ${a === 17 ? "Relay" : "Blades"}<img alt="" src="${art(b, 1)}">`;
  return `<img alt="" src="${art(a, 0)}">${l === 8 ? types[a].name : factions[l]} <b>VS</b> ${r === 8 ? types[b].name : factions[r]}<img alt="" src="${art(b, 1)}">`;
}
let duel = [77, 84];
function arena() {
  show(
    "Matchups",
    `<div class="pairs">${battles.map((_, i) => `<button data-cmd="load ${i}">${matchLabel(i)}</button>`).join("")}</div>
 <div class="duel-head"><h3>Head to head</h3><span>Standard forms · no outside prep</span></div>
 <div class="compare">${duel
   .map(
     (k, i) =>
       `<div class="team${i}"><select aria-label="${names[i]} fighter" id="duel${i}">${factions
         .map(
           (name, f) =>
             `<optgroup label="${name}">${members(f)
               .map(
                 (j) =>
                   `<option value="${j}" ${j === k ? "selected" : ""}>${types[j].name}</option>`,
               )
               .join("")}</optgroup>`,
         )
         .join("")}</select><div class="report"></div></div>`,
   )
   .join("")}</div>
 <footer><button data-cmd="duel" class="gold">Load duel</button></footer>`,
  );
  const reports = modal.querySelectorAll<HTMLElement>(".report");
  function inspect() {
    for (const [i, selected] of duel.entries()) {
      const k = counterPick(selected, duel[1 - i]),
        unit = types[k],
        enemy = counterPick(duel[1 - i], selected),
        rule = matchup(k, enemy),
        special = hero(k);
      const sig = signature(k);
      reports[i].innerHTML =
        `<img src="${art(k, i)}" alt="">${selected === 89 ? "<b>Omnitrix → " + unit.name + "</b>" : ""}<small>${unit.hp} HP · ${unit.power} DMG · ${unit.range} m reach</small><b>${special?.skill ?? unit.name}</b><p>${unit.role}</p>${sig ? "<b>" + sig.name + "</b><p>" + sig.note + "</p>" : ""}<details class="moves"><summary>Combat moves (3)</summary>${arsenal[k].map((m) => `<b>${m.name}</b><p>${tactics[m.tactic]}</p>`).join("")}</details><details class="moves"><summary>Finishers (${options(k, enemy, 0).length})</summary>${options(
          k,
          enemy,
          0,
        )
          .map(
            (id) =>
              `<b>${finishes[id].name}</b><p>${personal(profiles[k].id).includes(id) ? "Exclusive · " : ""}${finishes[id].impact} · ${["head", "body", "shoulder", "leg"][finishes[id].region]}</p>`,
          )
          .join(
            "",
          )}</details><em>${rule.reason || "Base interval " + unit.period + "s"}</em>`;
    }
  }
  for (const i of [0, 1])
    $("#duel" + i).onchange = (e) => {
      duel[i] = Number((e.currentTarget as HTMLSelectElement).value);
      inspect();
    };
  inspect();
}
function togglePreset(idx = featured, custom = false) {
  if (preset && idx < 0 && !custom) {
    order = preset.order;
    armies[0] = preset.armies[0];
    armies[1] = preset.armies[1];
    preset = undefined;
  } else {
    preset ??= {
      armies: armies.map((a) => a.slice()),
      order: order.map((a) => a.slice()),
    };
    if (!custom) featured = idx;
    for (const s of [0, 1]) {
      order[s] = custom
        ? [duel[s]]
        : battles[idx][0] === "omnitrix" && !s
          ? members(9).filter((k) => dna(k)?.chapter === 1)
          : battles[idx][0] === "guard"
            ? s
              ? [77, 88]
              : [37, 51]
            : battles[idx][0] === "relay"
              ? s
                ? [67, 76]
                : [17, 27]
              : battles[idx][0] === "mercenaries"
                ? [Number(battles[idx][s + 3])]
                : members(Number(battles[idx][s + 1]));
      armies[s] = types.map((_, i) => Number(order[s].includes(i)));
    }
  }
  mobileTeam = -1;
  units = deployment();
  view.arrange(units);
  paint();
}
let moments: { time: number; label: string }[] = [];
let finishList: Strike[] = [];
let chosenFinish: Strike | undefined;
function nextFinish(last = false) {
  if (!replay || !finishList.length) return;
  const current = chosenFinish;
  const same =
    current && time >= current.contact - 1.05 && time < current.contact + 0.12;
  const next = last
    ? finishList.at(-1)!
    : ((same
        ? finishList[finishList.indexOf(current) + 1]
        : finishList.find((a) => a.contact > time + 0.025)) ?? finishList[0]);
  const running = playing || last || time >= replay.duration;
  selected = undefined;
  featuredMove = undefined;
  chosenFinish = next;
  if (last) {
    speed = 0.5;
    $<HTMLSelectElement>("#player select").value = "0.5";
  }
  time = Math.max(0, next.contact - (running ? 0.95 : 0.027));
  view.cinema(replay, undefined, next);
  play(running);
}
let plays: Strike[] = [];
let featuredMove: Strike | undefined;
function nextMove() {
  chosenFinish = undefined;
  if (!replay || !plays.length) return;
  const running = playing || time >= replay.duration;
  const last = featuredMove;
  // Several attackers can release on the same tick. Preserve their order
  // while paused so a second tap can inspect the other side of a trade.
  const current =
    last && time >= last.start - 0.08 && time < last.release + 0.14;
  const a =
    (current && !running
      ? plays[plays.indexOf(last) + 1]
      : plays.find(
          (a) => a.release > (current ? last.release : time) + 0.001,
        )) ?? plays[0];
  selected = undefined;
  featuredMove = a;
  time = running
    ? Math.max(0, a.start - 0.05)
    : Math.max(
        a.start,
        a.release - Math.min(0.032, (a.release - a.start) * 0.12),
      );
  view.focus(a.hit.from, { replay, at: time, target: a.hit.to });
  play(running);
}
let combos: Replay["exchanges"] = [];
let selected: Replay["exchanges"][number] | undefined;
function nextCombo() {
  chosenFinish = undefined;
  if (!replay || !combos.length) return;
  selected = combos.find((e) => e.start > time + 0.16) ?? combos[0];
  const running = playing || time >= replay.duration;
  time =
    selected.start +
    (running
      ? 0
      : Math.min(
          0.34,
          ((selected.abort ?? selected.end) - selected.start) * 0.5,
        ));
  view.cinema(replay, selected);
  play(running);
}
let impacts: { time: number; x: number; z: number; y: number }[] = [];
function nextImpact() {
  chosenFinish = undefined;
  if (!replay || !impacts.length) return;
  const point = impacts.find((q) => q.time > time + 0.48) ?? impacts[0];
  const running = playing || time >= replay.duration;
  time = Math.max(
    0,
    Math.min(replay.duration - 0.01, point.time + (running ? -0.34 : 0.19)),
  );
  view.impact(point);
  play(running);
}
function highlights(r: Replay) {
  chosenFinish = undefined;
  finishList = score(r, units).executions;
  featuredMove = undefined;
  const sheet = score(r, units);
  plays = sheet.events
    .filter(
      (a) =>
        a.move &&
        a.landed &&
        a.release < r.deaths[a.hit.from] &&
        !sheet.pairs[a.hit.from].some(
          (e) => a.release > e.start && a.release < (e.abort ?? e.end),
        ),
    )
    .sort((a, b) => a.release - b.release || a.hit.from - b.hit.from);

  selected = undefined;
  combos = r.exchanges.filter(
    (e) => e.kind !== "riposte" && (!e.abort || e.abort - e.start > 0.58),
  );
  const points = [
    ...r.wrecks,
    ...r.failures
      .filter((b) => b.kind === "fuel")
      .map((b) => ({ ...b, y: 1.18 })),
  ].sort((a, b) => a.time - b.time);
  impacts = [];
  for (const point of points)
    if (
      point.time < r.duration - 0.21 &&
      point.time - (impacts.at(-1)?.time ?? -5) > 0.86
    )
      impacts.push(point);

  moments = [];
  for (const h of r.hits) {
    if (h.applied == null || h.secondary) continue;
    const id = units[h.from].kind,
      actor = types[id].name;
    const target = types[units[h.to].kind].name;
    const label = h.evade
      ? target + " · " + h.event
      : h.revived
        ? "The Immortal · Last stand"
        : h.combo
          ? actor + " · " + h.combo
          : h.form !== undefined
            ? actor + " · " + arsenal[id][h.form].name
            : h.signature
              ? actor + " · " + h.signature
              : h.event && h.event.length <= 20
                ? actor + " → " + target + " · " + h.event
                : h.grounded
                  ? actor + " grounded " + target
                  : h.fatal && hero(id)
                    ? actor + " · " + hero(id)!.skill
                    : "";
    if (label) moments.push({ time: h.applied, label });
  }
  const moves: { time: number; label: string }[] = [];
  for (const e of r.exchanges) {
    if (e.abort && e.abort < e.start + 0.34) continue;
    const reverse = e.kind === "reversal" || e.kind === "rescue";
    const from = types[units[reverse ? e.to : e.from].kind].name,
      to = types[units[reverse ? e.from : e.to].kind].name;
    const wreck = r.wrecks.find(
      (w) => w.victim === e.to && w.time >= e.start && w.time < e.end,
    );
    moves.push({
      time: e.start,
      label:
        from +
        (e.partner ? " + " + types[units[e.partner.i].kind].name : "") +
        " → " +
        to +
        " · " +
        (wreck && !beats[e.kind] ? "Wall breaker" : labels[e.kind]),
    });
  }
  moments = moves.concat(
    moments.filter((m) => !moves.some((v) => Math.abs(v.time - m.time) < 1.78)),
  );
  moments.sort((a, b) => a.time - b.time);
  let prev = -2;
  moments = moments.filter((m) => {
    if (m.time - prev < 1.78) return false;
    prev = m.time;
    return true;
  });
}
function audioButtons() {
  const b = $("[data-cmd=music]");
  b.setAttribute("aria-pressed", String(musicOn()));
  b.title = musicOn() ? "Turn off music" : "Turn on music";
  b.setAttribute("aria-label", b.title);
  $("[data-cmd=sound]").innerHTML = icon(soundOn() ? "volume-2" : "volume-x");
  refresh();
}
function toggleCamera() {
  if (!replay) return;
  view.cinema(view.cinematic() ? undefined : replay);
  localStorage.setItem("war-cinema", view.cinematic() ? "on" : "off");
}
function play(v: boolean) {
  playing = v;
  if (time >= replay!.duration && playing) time = 0;
  $("[data-cmd=play]").innerHTML = icon(v ? "pause" : "play");
  refresh();
}
function start() {
  if (!armies.every((a) => sum(a)) || busy) return;
  busy = true;
  validate();
  sfx(-1);
  const worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });
  worker.onmessage = async (e) => {
    worker.terminate();
    try {
      await view.ready();
    } catch {
      busy = false;
      paint();
      show(
        "Could not load models",
        "<p>Reload the page to retry downloading the battlefield assets.</p>",
      );
      return;
    }
    replay = e.data;
    highlights(replay!);
    if (view.auto() && localStorage.getItem("war-cinema") !== "off")
      view.cinema(replay);
    playing = true;
    time = 0;
    speed = 1;
    busy = false;
    mobileTeam = -1;
    paint();
  };
  worker.onerror = () => {
    worker.terminate();
    busy = false;
    paint();
    show("Battle interrupted", "<p>Please start the battle again.</p>");
  };
  worker.postMessage({
    units,
    seed: openingSeed ?? Math.random() * 4294967296,
  });
  openingSeed = undefined;
}
document.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;
  if (target === modal && e.clientX === 0) return;
  if (target === modal) {
    const box = modal.getBoundingClientRect();
    if (
      e.clientX < box.left ||
      e.clientX > box.right ||
      e.clientY < box.top ||
      e.clientY > box.bottom
    )
      modal.close();
  }
  const action = target.closest<HTMLElement>("[data-cmd]")?.dataset.cmd;
  if (!action || busy) return;
  const [cmd, a, b] = action.split(" "),
    s = Number(a),
    k = Number(b);
  unlock();
  if (cmd !== "sound") sfx(-2);
  switch (cmd) {
    case "light":
      view.changeLight(a === "dusk");
      localStorage.setItem("war-light", a);
      modal
        .querySelectorAll(".lighting button")
        .forEach((el, i) =>
          el.setAttribute("aria-pressed", String(i === view.dusk.value)),
        );
      break;
    case "graphics":
      graphics();
      break;
    case "photo":
      photo();
      break;
    case "grade":
      view.setQuality(s);
      localStorage.setItem("war-quality", String(view.quality()));
      describeQuality();
      break;
    case "finisher":
      nextFinish();
      break;
    case "last-finish":
      nextFinish(true);
      break;
    case "next-move":
      nextMove();
      break;
    case "combo":
      nextCombo();
      break;
    case "impact":
      nextImpact();
      break;
    case "music":
      toggleMusic();
      audioButtons();
      break;
    case "cinema":
      toggleCamera();
      break;
    case "inspect":
      view.inspect();
      break;
    case "focus":
      view.focus();
      break;
    case "home":
      view.home();
      break;
    case "sound":
      toggle();
      audioButtons();
      break;
    case "full":
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
      break;
    case "help":
      if (replay) play(false);
      show(
        "How to play",
        `<div class="help"><h3>Build your armies</h3><p>Choose Desert, Snow or Jungle. Click Add unit to mix ${types.length} types, or roll the dice for a surprise army. Search by name or power. Choose Ben 10 to browse transformations by collection. Ben Tennyson selects a counter on deployment. Pick a specific form to lock it in for the fight. Archive designs have speculative powers. Select a faction to add every member at once. Matchups opens full-team battles or lets you compare any two opponents and load a duel. The cards show base damage before counters, buffs and dodges. Strong characters use their usual forms, without one-off power boosts. Cross-universe scaling is estimated. Restore armies brings back your earlier lineup. Type a quantity or use + and −. Each side can bring 100 units.</p><h3>Explore the battlefield</h3><p>Press C for a moving cinematic view. Drag to take over and orbit. Use WASD or right drag to pan. Scroll to zoom. On touchscreens, drag with one finger or pinch and pan with two. Double-click a fighter to follow it, or press F to follow a random unit. Press V or tap the tracked portrait for a close-up. Repeat to cycle living fighters. In close-up, the Star Wars and Mercenary portraits show the current combat state. Press R to reset the view.</p><h3>Watch the fight</h3><p>Last army standing wins. Space pauses or resumes. Use the timeline or arrow keys to rewind and skip ahead, and the speed menu for slow motion. Next finisher (X) frames the killing strike and briefly slows contact at 1×. Pause first to stop just before impact. The result screen replays the last finisher at half speed. Next move (K) follows a fighter through an individual technique. Pause first to inspect its release. Next combo (J) tracks the next exchange, including team attacks and rescues. Next impact (I) moves the camera to a collapse or explosion. Pause first to inspect the impact frame. C returns to the cinematic camera. Press G for graphics presets, exposure and focus blur. Press P to pause and capture a clean PNG. Setup takes you back to your armies. The music note switches the soundtrack on or off. The speaker mutes all audio.</p><p>Contains stylized blood and dismemberment.</p></div>`,
      );
      break;
    case "close":
      modal.close();
      break;
    case "team":
      mobileTeam = s;
      paint();
      break;
    case "close-team":
      mobileTeam = -1;
      paint();
      break;
    case "maps":
      show(
        "Battlefield",
        '<div class="maplist">' +
          maps
            .map(
              (m, i) =>
                `<button data-cmd="map ${i}" aria-pressed="${map === i}"><img src="/map${i}.webp" alt="">${m}</button>`,
            )
            .join("") +
          "</div>",
      );
      break;
    case "map":
      map = s;
      view.map(s);
      paint();
      modal.close();
      break;
    case "minus":
      if (armies[s][k] === 0) order[s] = order[s].filter((n) => n !== k);
      else armies[s][k]--;
      update(s);
      break;
    case "plus":
      if (sum(armies[s]) < cap) armies[s][k]++;
      else notice();
      update(s);
      break;
    case "clear":
      armies[s].fill(0);
      order[s] = [];
      update(s);
      break;
    case "random":
      armies[s].fill(0);
      order[s] = [];
      while (order[s].length < 4) {
        const n = Math.floor(Math.random() * types.length);
        if (!order[s].includes(n)) {
          order[s].push(n);
          armies[s][n] =
            1 + Math.floor(Math.random() * Math.min(16, 1050 / types[n].hp));
        }
      }
      update(s);
      break;
    case "add":
      side = s;
      library();
      break;
    case "arena":
      arena();
      break;
    case "load":
      modal.close();
      togglePreset(s);
      break;
    case "duel":
      modal.close();
      togglePreset(-1, true);
      break;
    case "showdown":
      togglePreset(preset ? -1 : featured);
      break;
    case "filter":
      category = s;
      chapter = -1;
      $<HTMLSelectElement>("#era").value = "-1";
      modal
        .querySelectorAll("[data-cmd^=filter]")
        .forEach((el, i) =>
          el.setAttribute("aria-pressed", String(i === s + 1)),
        );
      cards();
      break;
    case "squad": {
      const add = chapterMembers().filter((i) => !armies[side][i]);
      if (add.length + sum(armies[side]) > cap) {
        $("#capacity").textContent = "Need " + add.length + " open slots";
        break;
      }
      for (const i of add) {
        armies[side][i] = 1;
        if (!order[side].includes(i)) order[side].push(i);
      }
      update(side);
      cards();
      break;
    }
    case "pick": {
      if (armies[side][s]) {
        order[side] = order[side].filter((n) => n !== s);
        armies[side][s] = 0;
      } else if (sum(armies[side]) < cap) {
        if (!order[side].includes(s)) order[side].push(s);
        armies[side][s] = 1;
      } else {
        $("#capacity").innerText = "Army full · remove units first";
        break;
      }
      update(side);
      updateCard(s);
      $("#army" + side + " .rows").scrollTop = 9999;
      break;
    }
    case "start":
      start();
      break;
    case "edit":
      replay = undefined;
      playing = false;
      time = 0;
      view.home();
      paint();
      break;
    case "again":
      chosenFinish = undefined;
      time = 0;
      $("#outcome").hidden = true;
      play(true);
      break;
    case "play":
      play(!playing);
      break;
  }
});
function notice() {
  if ($("#toast")) return;
  const t = document.createElement("div");
  t.id = "toast";
  t.textContent = "100 units per army";
  document.body.append(t);
  setTimeout(() => t.remove(), 1750);
}
document.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === "era") {
    chapter = Number(el.value);
    cards();
    return;
  }
  if (el.id === "search") {
    cards();
    return;
  }
  if (el.type === "range") {
    featuredMove = undefined;
    play(false);
    time =
      replay!.duration - Number(el.value) < 0.002
        ? replay!.duration
        : Number(el.value);
    return;
  }
  if (el.type === "select-one") {
    speed = +el.value;
    return;
  }
  if (el.type !== "number" || busy) return;
  const s = Number(el.dataset.side),
    k = Number(el.dataset.kind),
    a = armies[s];
  const n = Math.max(
    0,
    Math.min(cap - sum(a) + a[k], Math.floor(Number(el.value) || 0)),
  );
  if (n < +el.value) notice();
  if (el.value !== "") el.value = String(n);
  a[k] = n;
  update(s, false);
  const minus = el.previousElementSibling!;
  minus.innerHTML = icon(n ? "minus" : "x");
  refresh();
});
document.addEventListener("focusout", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type === "number" && !el.value) el.value = "0";
});
document.addEventListener("fullscreenchange", () => {
  $("[data-cmd=full]").innerHTML = icon(
    document.fullscreenElement ? "minimize" : "maximize",
  );
  refresh();
});
window.addEventListener("keydown", (e) => {
  if (
    modal.open ||
    e.target instanceof HTMLSelectElement ||
    (e.target instanceof HTMLInputElement && e.target.type !== "range")
  )
    return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key.toLowerCase() === "g") return graphics();
  if (e.key.toLowerCase() === "p") return photo();
  if (e.key.toLowerCase() === "f") view.focus();
  if (e.key.toLowerCase() === "r") view.home();
  if (!replay) return;
  if (e.key.toLowerCase() === "v") view.inspect();
  if (e.key.toLowerCase() === "x") nextFinish();
  if (e.key.toLowerCase() === "k") nextMove();
  if (e.key.toLowerCase() === "j") nextCombo();
  if (e.key.toLowerCase() === "i") nextImpact();
  if (e.key.toLowerCase() === "c") toggleCamera();
  if (e.code === "Space") {
    e.preventDefault();
    play(!playing);
  }
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    play(false);
    time = Math.min(
      replay.duration,
      Math.max(0, time + (e.key === "ArrowLeft" ? -1 : 1)),
    );
  }
});
const readout = new Float32Array(4);
function tick(now: number) {
  const delta = Math.min(0.18, (now - previous) / 1000);
  previous = now;
  idle += delta;
  const before = time;
  let rate = speed;
  if (replay && playing) {
    // Only the requested 1x finishing shot gets an impact ramp. Explicit
    // replay speeds, reduced motion and ordinary playback stay untouched.
    if (chosenFinish && view.cinematic() && speed === 1 && view.auto()) {
      const age = time - chosenFinish.contact;
      rate = 1 - 0.83 * ease(-0.185, -0.02, age) * (1 - ease(0.05, 0.32, age));
    }
    time = Math.min(replay.duration, time + delta * rate);

    if (time === replay.duration) play(false);
  }
  const total = view.render(replay ? time : idle, replay, delta);
  if (modal.open) {
    const sample = modal.querySelector<HTMLCanvasElement>("#sample");
    if (sample) {
      const ctx = sample.getContext("2d")!;
      const z = Math.min(
        sample.width / field.width,
        sample.height / field.height,
      );
      const w = field.width * z,
        h = field.height * z;
      ctx.clearRect(0, 0, sample.width, sample.height);
      ctx.drawImage(
        field,
        (sample.width - w) / 2,
        (sample.height - h) / 2,
        w,
        h,
      );
      const pipeline =
        view.quality() > 0 && field.dataset.atmosphere === "WebGPU"
          ? "WebGPU atmosphere"
          : "WebGL";
      const label = `${pipeline} · ${field.width} × ${field.height}`;
      if ($("#pipeline").textContent !== label)
        $("#pipeline").textContent = label;
    }
  }
  mix(replay, units, before, time, rate, view.camera, playing);
  if (replay) {
    $("[data-cmd=cinema]").setAttribute(
      "aria-pressed",
      String(view.cinematic()),
    );
    const tracked = view.tracked(),
      badge = $("#tracked");
    badge.hidden = tracked < 0 || time >= replay.duration;
    if (!badge.hidden) {
      const { side, kind } = units[tracked],
        unit = types[kind];
      const frame = replay.frames[Math.floor(time * hz)],
        hp = Math.ceil(frame[tracked * stride + 6]),
        n = frame[tracked * stride + 7];
      if (badge.dataset.tracked !== String(tracked)) {
        badge.dataset.tracked = String(tracked);
        badge.className = "team" + side;
        $<HTMLImageElement>("#tracked img").src = art(kind, side);
        $("#tracked b").textContent = names[side] + " " + unit.name;
      }
      badge.classList.toggle("close", view.close());
      const sheet = score(replay, units),
        move = actionAt(sheet, tracked, time),
        reaction = reactionAt(sheet, tracked, time);
      const showing =
        featuredMove?.hit.from === tracked &&
        time >= featuredMove.start - 0.06 &&
        time < Math.max(featuredMove.end, featuredMove.contact + 0.12)
          ? featuredMove
          : undefined;
      const currentMove = move?.move ? move : showing;
      const phase =
        currentMove &&
        (time < currentMove.release - 0.065
          ? "Windup"
          : time <= currentMove.release + 0.074
            ? "Release"
            : time < currentMove.contact
              ? "In flight"
              : "Recovery");
      const activePair = sheet.pairs[tracked].find(
        (e) => time >= e.start && time < (e.abort ?? e.end),
      );
      const finishing = sheet.finishing[tracked].find(
        (a) => time >= a.release - 0.56 && time < a.release + 0.51,
      );
      const state = !hp
        ? ""
        : finishing?.hit.finish && !activePair
          ? finishes[finishing.hit.finish].name
          : activePair
            ? labels[activePair.kind]
            : currentMove?.move
              ? currentMove.move.name + " · " + phase
              : reaction && time - reaction.contact < 0.28
                ? reaction.hit.evade
                  ? "Evading"
                  : reaction.hit.ward
                    ? "Guarding"
                    : reaction.region === 3
                      ? "Stumbling"
                      : "Reeling"
                : move?.hit.signature;
      $("#tracked span").textContent =
        (hp ? hp + " / " + unit.hp + " HP" : "Fallen") +
        " · " +
        (state ||
          (kind >= 77 && kind < 89 && view.close()
            ? weaponState(
                kind,
                tracked,
                time,
                replay,
                score(replay, units),
                frame[tracked * stride + 6] / unit.hp,
                readout,
                0,
              )
            : n + (n === 1 ? " kill" : " kills")));
      $<HTMLMeterElement>("#tracked meter").value = hp / unit.hp;
    }
    $("#left").textContent = String(total[0]);
    $("#right").textContent = String(total[1]);
    $("#now").textContent = clock(time);
    const slider = $<HTMLInputElement>("[type=range]");
    slider.value = String(time);
    slider.style.setProperty("--fill", (time / replay.duration) * 100 + "%");
    const tag = $("#highlight");
    const focus =
      chosenFinish &&
      time >= chosenFinish.contact - 1 &&
      time < chosenFinish.contact + 1.4
        ? chosenFinish
        : undefined;
    const fin =
      focus ??
      (selected && time >= selected.start && time < selected.end
        ? undefined
        : finishList.find((a) => time >= a.contact && time < a.contact + 1.14));
    tag.classList.toggle("elimination", !!fin);
    const moment = fin
      ? {
          label:
            finishes[fin.hit.finish!].name +
            " · " +
            types[fin.kind].name +
            " → " +
            types[units[fin.hit.to].kind].name,
        }
      : selected &&
          view.cinematic() &&
          time >= selected.start &&
          time < (selected.abort ?? selected.end)
        ? { label: labels[selected.kind] }
        : moments.find((m) => time >= m.time && time < m.time + 1.62);
    tag.hidden = !moment || tracked >= 0 || time === replay.duration;
    if (!tag.hidden && tag.textContent !== moment?.label)
      tag.textContent = moment!.label;
    const end = $("#outcome");
    end.hidden = time < replay.duration;
    if (!end.hidden) {
      $("#outcome h2").textContent =
        (total[0] && total[1]) || !sum(total)
          ? "Draw"
          : (total[0] ? "Blue" : "Red") + " wins";
      const best = replay.kills.indexOf(Math.max(...replay.kills)),
        ace = units[best];
      $("#outcome div").innerHTML =
        sum(total) +
        " surviving · " +
        (units.length - sum(total)) +
        " fallen" +
        (replay.wrecks.length + replay.failures.length
          ? "<br>" +
            replay.wrecks.length +
            " structures · " +
            replay.failures.length +
            " objects destroyed"
          : "") +
        "<br><strong>" +
        names[ace.side] +
        " " +
        types[ace.kind].name +
        " · " +
        replay.kills[best] +
        (replay.kills[best] === 1 ? " kill" : " kills") +
        "</strong>";
    }
  }
  requestAnimationFrame(tick);
}
const solo = query
  .get("duel")
  ?.split(",")
  .map((x) => types.findIndex((_, k) => (hero(k)?.id ?? String(k)) === x));
if (solo?.length === 2 && solo.every((i) => i >= 0)) {
  duel = solo;
  togglePreset(featured, true);
} else if (deepLink && linked >= 0) {
  togglePreset();
} else {
  featured = 1;
  view.arrange(units);
  paint();
}
requestAnimationFrame(tick);

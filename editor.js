// Missions-Werkstatt: a step-by-step mission editor for children (with an adult).
// With `uv run scripts/mission_editor.py` missions are saved as files in
// missions/. Without that server (e.g. on GitHub Pages) they are saved in this
// browser's localStorage, where the game picks them up as well.
(() => {
  "use strict";

  const app = document.getElementById("app");
  const storageBadge = document.getElementById("storage-badge");
  const world = { width: 2590, height: 1776 };
  const DRAFT_KEY = "missionDraft";
  const BROWSER_KEY = "customMissions";

  // ----- Small DOM helper -----

  function h(tag, props = {}, ...children) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
      else if (key === "class") element.className = value;
      else if (key in element && key !== "list") element[key] = value;
      else element.setAttribute(key, value);
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      element.append(...(child instanceof Node ? [child] : Pictures.nodes(child)));
    }
    return element;
  }

  // ----- Ideas for the child -----

  const templates = [
    {
      id: "water", emoji: "🎣", label: "Ins Wasser gefallen",
      title: "{person} ist ins Wasser gefallen!",
      description: "{person} hat {start} gespielt und ist ins Wasser geplumpst! Alles ist nass. Hol {person} schnell ab und bring {person} {ziel}.",
      pickup: "Brrr, ist das kalt! Schnell {ziel}!",
      success: "Danke, {name}! {person} ist wieder trocken und warm.",
      pictures: ["💦", "{who}", "🥶"]
    },
    {
      id: "rain", emoji: "🌧️", label: "Im Regen",
      title: "{person} steht im Regen",
      description: "{person} ist {start} und es regnet in Strömen! {person} hat keinen Schirm. Hol {person} ab und bring {person} {ziel}.",
      pickup: "Puh, endlich im Trockenen! Jetzt {ziel}.",
      success: "Super, {name}! {person} ist trocken angekommen.",
      pictures: ["🌧️", "{who}", "☂️"]
    },
    {
      id: "forgot", emoji: "⏰", label: "Vergessen",
      title: "{person} wurde vergessen",
      description: "Oje! {person} wartet {start} und niemand hat {person} abgeholt. Fahr hin und bring {person} {ziel}.",
      pickup: "Endlich! Danke, dass du gekommen bist!",
      success: "Toll gemacht, {name}! {person} ist angekommen.",
      pictures: ["⏰", "{who}", "😢"]
    },
    {
      id: "train", emoji: "🚆", label: "Kommt mit dem Zug",
      title: "{person} kommt mit dem Zug",
      description: "{person} kommt mit dem Zug und wartet {start}. Hol {person} ab und bring {person} {ziel}.",
      pickup: "Hallo! Schön, dass du mich abholst! Los geht's {ziel}.",
      success: "Danke fürs Fahren, {name}!",
      pictures: ["🚆", "{who}", "🧳"],
      start: "am Bahnhof"
    },
    {
      id: "party", emoji: "🎂", label: "Zur Party",
      title: "Ab zur Party!",
      description: "{person} ist {start} und will unbedingt zur Geburtstagsparty! Hol {person} ab und bring {person} {ziel}.",
      pickup: "Juhu, Party! Schnell {ziel}!",
      success: "Hurra, {name}! {person} ist pünktlich zur Party gekommen.",
      pictures: ["🎂", "{who}", "🎈"],
      end: "zur Party"
    },
    {
      id: "animal", emoji: "🐶", label: "Tier weggelaufen",
      title: "{person} ist weggelaufen!",
      description: "{person} ist ausgebüxt und sitzt jetzt {start}. Fang {person} ein und bring {person} {ziel}.",
      pickup: "Hab dich! Jetzt geht's {ziel}.",
      success: "Super, {name}! {person} ist wieder da.",
      pictures: ["🐾", "{who}", "🏠"],
      who: "🐶"
    },
    {
      id: "hurt", emoji: "🩹", label: "Wehgetan",
      title: "{person} hat sich wehgetan",
      description: "{person} ist {start} hingefallen und das Knie tut weh. Hol {person} vorsichtig ab und bring {person} {ziel}.",
      pickup: "Aua! Fahr bitte vorsichtig {ziel}.",
      success: "Danke, {name}! {person} hat ein Pflaster bekommen und lacht wieder.",
      pictures: ["🩹", "{who}", "🏥"],
      end: "zum Doktor"
    },
    {
      id: "shopping", emoji: "🛒", label: "Zu viel eingekauft",
      title: "Zu viel eingekauft",
      description: "{person} war {start} einkaufen und hat viel zu viele Taschen! Hol {person} ab und bring {person} {ziel}.",
      pickup: "Uff, die Taschen sind schwer! Ab {ziel}.",
      success: "Danke, {name}! Alle Einkäufe sind gut angekommen.",
      pictures: ["🛒", "{who}", "🛍️"],
      start: "beim Supermarkt"
    },
    {
      id: "own", emoji: "✏️", label: "Eigene Idee",
      title: "{person} braucht Hilfe",
      description: "{person} ist {start} und braucht Hilfe. Hol {person} ab und bring {person} {ziel}.",
      pickup: "Danke, dass du kommst! Auf geht's {ziel}.",
      success: "Danke, {name}! Mission geschafft.",
      pictures: ["⭐", "{who}", "❓"]
    }
  ];
  const templateById = id => templates.find(template => template.id === id) || templates[templates.length - 1];

  // Used when data/persons.json could not be loaded.
  const fallbackPeople = [
    ["Mama", "👩"], ["Papa", "👨"], ["Oma", "👵"], ["Opa", "👴"], ["Hanna", "👧"], ["Ronja", "👧"],
    ["Anton", "👦"], ["Reinhard", "🧔"], ["Yassi", "🧑"], ["Bello", "🐶"], ["Mimi", "🐱"], ["Hoppel", "🐰"]
  ];
  const fallbackCallers = ["Mama", "Papa", "Oma", "Opa", "Tante", "Onkel", "Lehrerin", "Trainer", "Nachbarin"];
  // Callers that are not people in data/persons.json.
  const otherCallers = ["Polizei", "Feuerwehr"];

  // [name, emoji, person id or null] for the name chips.
  function personSuggestions(fallback) {
    const persons = Entities.all().persons;
    if (!persons.length) return fallback.map(([name, emoji = ""]) => [name, emoji, null]);
    return persons.map(person => [Entities.personName(person), person.emoji, person.id]);
  }
  const startPlaces = ["beim Badeteich", "an der Donau", "am Bahnhof", "beim Sportplatz", "in der Schule", "beim Spielplatz", "beim Friedhof", "beim Wirtshaus", "im Kindergarten", "beim Supermarkt"];
  const endPlaces = ["nach Hause", "zum Badeteich", "zum Bahnhof", "zum Sportplatz", "zur Schule", "zum Spielplatz", "zur Oma", "zum Doktor", "zur Party", "zum Supermarkt"];
  const emojiGroups = [
    ["Menschen", "👩 👨 👵 👴 👧 👦 👶 🧔 🧑 👮 👩‍🚒 👨‍🍳 🧙 🤴 👸 🦸"],
    ["Gesichter", Pictures.group("Menschen").join(" ")],
    ["Tiere", "🐶 🐱 🐰 🐹 🐭 🐻 🐼 🦊 🐸 🐢 🐟 🦆 🐴 🐮 🐷 🦄"],
    ["Orte", "🏠 🏫 🏥 🏪 ⛪ 🏰 🎡 🏟️ 🌳 🌊 🏖️ ⛺ 🚉 🍦 🏊 🎪"],
    ["Gebäude", Pictures.group("Orte").join(" ")],
    ["Wetter", "☀️ 🌧️ ⛈️ ❄️ 🌈 💨 🌙 ⭐ ☂️ 🔥 💧 🌪️"],
    ["Fahrzeuge", "🚗 🚓 🚑 🚒 🚌 🚆 🚲 🛴 🚜 ✈️ 🚀 ⛵"],
    ["Dinge", "🎣 ⚽ 🎂 🎈 🎁 🧳 🛒 🛍️ 🩹 🔑 📱 🍕 🍰 🍎 🧸 🎸"],
    ["Gefühle", "😀 😂 😢 😱 🥶 🥵 😴 🤒 😍 😡 🤔 🥳"]
  ].map(([name, list]) => [name, list.split(" ")]);

  // ----- Text helpers -----

  function capitalize(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  function fillTemplate(text, draft) {
    return capitalize(text
      .replaceAll("{person}", draft.person || "…")
      .replaceAll("{start}", draft.startName || "…")
      .replaceAll("{ziel}", draft.endName || "…"));
  }

  // Phrase for a street, e.g. "in der Kirchengasse" or "bei der Bahnstraße".
  function placePhrase(streetName) {
    if (!streetName) return "";
    return /(gasse|straße|strasse|lände)$/i.test(streetName) ? `in der ${streetName}` : `beim ${streetName}`;
  }

  // Phrase for a known place: a matching suggestion ("am Bahnhof", "zur Oma"),
  // otherwise "beim Wirtshaus Flo" / "zu Sebis Haus". Adults can fix it at the end.
  function placePhraseFor(place, which) {
    const name = place.name.toLowerCase();
    if (which === "start" && name === "zuhause") return "zu Hause";
    const phrases = which === "start" ? startPlaces : endPlaces;
    const match = phrases.find(phrase => name.includes(phrase.split(" ").pop().toLowerCase()));
    if (match) return match;
    // "Omas Haus", "Sebis Haus": no article after the name of a person.
    const firstWord = place.name.split(" ")[0];
    const possessive = Entities.all().persons.some(person =>
      [person.first_name, person.nickname].some(n => n && `${n}s` === firstWord));
    if (which === "start") return possessive ? `bei ${place.name}` : `beim ${place.name}`;
    return possessive ? `zu ${place.name}` : `zum ${place.name}`;
  }

  // ----- Storage: files via the local server, or this browser -----

  const store = {
    mode: "browser",

    async detect() {
      try {
        const response = await fetch("api/missions", { cache: "no-store" });
        const data = response.ok ? await response.json() : null;
        if (Array.isArray(data)) this.mode = "api";
      } catch {
        this.mode = "browser";
      }
    },

    readBrowser() {
      try {
        const list = JSON.parse(localStorage.getItem(BROWSER_KEY) || "[]");
        return Array.isArray(list) ? list : [];
      } catch (error) {
        console.warn("Gespeicherte Missionen konnten nicht gelesen werden.", error);
        return [];
      }
    },

    writeBrowser(list) {
      localStorage.setItem(BROWSER_KEY, JSON.stringify(list));
    },

    // [{ key, source: "file" | "builtin" | "browser", mission }]
    async list() {
      if (this.mode === "api") {
        const response = await fetch("api/missions", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return (await response.json()).map(({ file, mission }) => ({ key: file, source: "file", mission }));
      }
      const builtin = [];
      try {
        const files = await (await fetch("missions/index.json")).json();
        for (const file of files) {
          try {
            builtin.push({ key: file, source: "builtin", mission: await (await fetch(`missions/${file}`)).json() });
          } catch (error) {
            console.warn(`Mission ${file} konnte nicht geladen werden.`, error);
          }
        }
      } catch (error) {
        console.warn("Missionsliste konnte nicht geladen werden.", error);
      }
      const own = this.readBrowser().map(({ id, mission }) => ({ key: id, source: "browser", mission }));
      return [...own, ...builtin];
    },

    async save(key, mission) {
      if (this.mode === "api") {
        const response = await fetch(key ? `api/missions/${key}` : "api/missions", {
          method: key ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(mission)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
        return result.file;
      }
      const list = this.readBrowser();
      const id = key || `browser-${Date.now()}`;
      const existing = list.find(item => item.id === id);
      if (existing) existing.mission = mission;
      else list.unshift({ id, mission });
      this.writeBrowser(list);
      return id;
    },

    async remove(key) {
      if (this.mode === "api") {
        const response = await fetch(`api/missions/${key}`, { method: "DELETE" });
        if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || `HTTP ${response.status}`);
        return;
      }
      this.writeBrowser(this.readBrowser().filter(item => item.id !== key));
    }
  };

  // ----- Draft (the mission being built) -----

  function newDraft() {
    return {
      editing: null, step: 0, template: null,
      person: "", personId: null, who: "", caller: "", callerId: null,
      start: null, startName: "", startPlaceId: null, end: null, endName: "", endPlaceId: null,
      pictures: [], texts: { title: "", description: "", pickup: "", success: "" }, touched: {}
    };
  }

  let draft = null;
  let missionList = [];

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (error) {
      console.warn("Entwurf konnte nicht gesichert werden.", error);
    }
  }

  function loadDraft() {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      return saved && typeof saved === "object" && saved.texts ? saved : null;
    } catch {
      return null;
    }
  }

  function clearDraft() {
    localStorage.removeItem(DRAFT_KEY);
  }

  // Texts follow the chosen idea until the adult edits them by hand.
  function refreshTexts() {
    const template = templateById(draft.template);
    for (const key of ["title", "description", "pickup", "success"]) {
      if (!draft.touched[key]) draft.texts[key] = fillTemplate(template[key], draft);
    }
  }

  const samePoint = (a, b) => Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a[1] === b[1];

  // A person id is used as long as the name still belongs to that person
  // (typing another name makes it free text again).
  function personRef(id, name) {
    const person = Entities.person(id);
    return person && name.trim() === Entities.personName(person) ? id : null;
  }

  // A place id is used as long as the point was not moved on the map.
  function placeRef(which) {
    const id = draft[`${which}PlaceId`];
    if (typeof id === "string" && samePoint(draft[which], Entities.point(id))) return id;
    return draft[which].map(value => Math.round(value * 10) / 10);
  }

  function draftToMission() {
    const mission = {
      title: draft.texts.title.trim(),
      caller: personRef(draft.callerId, draft.caller) ?? draft.caller.trim(),
      person: personRef(draft.personId, draft.person) ?? "",
      picture: draft.pictures.join(" "),
      description: draft.texts.description.trim(),
      mission_location: placeRef("start"),
      mission_end: placeRef("end"),
      pickup_message: draft.texts.pickup.trim(),
      success_message: draft.texts.success.trim()
    };
    for (const key of Object.keys(mission)) if (mission[key] === "") delete mission[key];
    return mission;
  }

  function missionToDraft(entry) {
    const mission = entry.mission;
    const result = newDraft();
    result.editing = { key: entry.key, source: entry.source };
    result.template = "own";
    result.caller = Entities.callerName(mission.caller || "");
    result.callerId = Entities.person(mission.caller) ? mission.caller : null;
    const person = Entities.person(mission.person);
    if (person) {
      result.person = Entities.personName(person);
      result.personId = person.id;
      result.who = person.emoji;
    }
    for (const [which, key] of [["start", "mission_location"], ["end", "mission_end"]]) {
      const point = Entities.point(mission[key]);
      result[which] = point && [...point];
      result[`${which}PlaceId`] = Entities.place(mission[key]) ? mission[key] : null;
    }
    result.pictures = (mission.picture || "").split(/\s+/).filter(Boolean).slice(0, 3);
    result.texts = {
      title: mission.title || "",
      description: mission.description || "",
      pickup: mission.pickup_message || "",
      success: mission.success_message || ""
    };
    result.touched = { title: true, description: true, pickup: true, success: true };
    result.step = 6;
    return result;
  }

  // ----- Home: list of missions -----

  const homeTabs = [["missions", "🗺️ Missionen"], ["persons", "🧑 Personen"], ["places", "📍 Orte"]];
  let homeTab = "missions";

  async function showHome(message, tab = homeTab) {
    homeTab = tab;
    app.replaceChildren(h("p", { class: "loading" }, "Einen Moment …"));
    try {
      missionList = await store.list();
    } catch (error) {
      console.error("Missionen konnten nicht geladen werden.", error);
      missionList = [];
    }
    const children = [];
    if (message) children.push(h("p", { class: "notice" }, message));
    children.push(h("div", { class: "home-tabs", role: "tablist" }, homeTabs.map(([id, label]) => h("button", {
      class: `tab${id === tab ? " selected" : ""}`, type: "button", role: "tab", "aria-selected": String(id === tab),
      onclick: () => showHome(undefined, id)
    }, label))));
    if (tab === "persons") children.push(...personsHome());
    else if (tab === "places") children.push(...placesHome());
    else children.push(...missionsHome());
    app.replaceChildren(...children.filter(Boolean));
  }

  function missionsHome() {
    const saved = loadDraft();
    const children = [];
    if (store.mode === "browser") {
      children.push(h("p", { class: "notice" },
        "Deine Missionen werden nur in diesem Browser gespeichert und sind hier im Spiel sofort spielbar. ",
        "Damit sie für immer im Spiel landen, mit ⬇ herunterladen – oder den Editor lokal starten: ",
        h("code", {}, "uv run scripts/mission_editor.py")));
    }
    if (saved) {
      children.push(h("div", { class: "card draft-banner" },
        h("span", {}, `✏️ Du warst gerade an einer Mission dran${saved.texts.title ? `: „${saved.texts.title}“` : ""}.`),
        h("button", { class: "big-button green", onclick: () => { draft = saved; showStep(); } }, "Weitermachen"),
        h("button", { class: "big-button plain", onclick: () => { clearDraft(); showHome(); } }, "Verwerfen")));
    }
    children.push(h("div", { class: "home-head" },
      h("h1", {}, "Meine Missionen"),
      h("button", { class: "big-button green", onclick: startNew }, "➕ Neue Mission")));
    if (!missionList.length) children.push(h("p", { class: "hint" }, "Noch keine Missionen – leg gleich los!"));
    children.push(h("div", { class: "mission-grid" }, missionList.map(missionTile)));
    return children;
  }

  function missionTile(entry) {
    const { mission, source } = entry;
    const editable = source !== "builtin";
    const label = source === "file" ? `📁 ${entry.key}` : source === "browser" ? "💻 nur in diesem Browser" : "🔒 im Spiel eingebaut";
    const tile = h(editable ? "button" : "div", {
      class: "mission-tile",
      type: editable ? "button" : undefined,
      onclick: editable ? () => { draft = missionToDraft(entry); saveDraft(); showStep(); } : undefined,
      title: editable ? "Bearbeiten" : undefined
    },
      h("span", { class: "pic" }, mission.picture || "📞"),
      h("strong", {}, mission.title),
      h("small", {}, mission.caller ? `📞 ${Entities.callerName(mission.caller)}` : ""),
      h("small", {}, label));
    const tools = [
      h("button", { class: "icon-button", type: "button", title: "Im Spiel ausprobieren", "aria-label": "Im Spiel ausprobieren", onclick: () => tryInGame(entry.key) }, "🎮")
    ];
    if (source === "browser") {
      tools.push(h("button", { class: "icon-button", type: "button", title: "Als Datei herunterladen", "aria-label": "Als Datei herunterladen", onclick: () => download(mission) }, "⬇"));
    }
    if (editable) {
      tools.push(h("button", {
        class: "icon-button", type: "button", title: "Löschen", "aria-label": `${mission.title} löschen`,
        onclick: async () => {
          if (!confirm(`Mission „${mission.title}“ wirklich löschen?`)) return;
          try {
            await store.remove(entry.key);
            showHome("🗑 Mission gelöscht.");
          } catch (error) {
            alert(`Löschen hat nicht geklappt: ${error.message}`);
          }
        }
      }, "🗑"));
    }
    return h("div", { class: "tile-wrap" }, tile, h("div", { class: "tile-tools" }, tools));
  }

  function tryInGame(key) {
    window.open(`index.html?mission=${encodeURIComponent(key)}`, "_blank");
  }

  function download(mission) {
    const blob = new Blob([JSON.stringify(mission, null, 4) + "\n"], { type: "application/json" });
    const slug = mission.title.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    const link = h("a", { href: URL.createObjectURL(blob), download: `mission-${slug || "neu"}.json` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function startNew() {
    draft = newDraft();
    saveDraft();
    showStep();
  }

  // ----- Wizard -----

  const steps = [
    { title: () => "Was ist passiert?", render: renderStory, check: () => draft.template ? "" : "Tipp auf eine Idee!" },
    { title: () => "Wer braucht Hilfe?", render: renderPerson, check: () => draft.person.trim() || draft.editing ? "" : "Wie heißt die Person?" },
    { title: () => `Wo ist ${draft.person || "die Person"}?`, render: () => renderPlace("start"), check: () => checkPlace("start") },
    { title: () => `Wohin soll ${draft.person || "die Person"}?`, render: () => renderPlace("end"), check: () => checkPlace("end") },
    { title: () => "Wer ruft dich an?", render: renderCaller, check: () => draft.caller.trim() ? "" : "Wer ruft an?" },
    { title: () => "Such 3 Bilder aus!", render: renderPictures, check: () => draft.pictures.length ? "" : "Such mindestens ein Bild aus!" },
    { title: () => "Fertig! So sieht's aus:", render: renderFinish, check: checkFinish }
  ];

  function checkPlace(which) {
    if (!draft[which]) return "Tipp auf die Karte!";
    if (!draft[`${which}Name`].trim() && !draft.editing) return "Wie heißt der Ort?";
    return "";
  }

  function checkFinish() {
    if (!draft.texts.title.trim()) return "Die Mission braucht einen Titel.";
    if (!draft.texts.description.trim()) return "Die Mission braucht einen Text.";
    if (!draft.start || !draft.end) return "Start und Ziel fehlen noch.";
    return "";
  }

  let warning;

  function showStep() {
    const step = steps[draft.step];
    saveDraft();
    warning = h("p", { class: "warning", role: "alert" });
    const last = draft.step === steps.length - 1;
    const card = h("section", { class: "card" },
      h("div", { class: "wizard-top" },
        h("div", { class: "dots", "aria-label": `Schritt ${draft.step + 1} von ${steps.length}` },
          steps.map((_, index) => h("span", { class: index < draft.step ? "done" : index === draft.step ? "current" : "" }))),
        h("button", { class: "icon-button close", type: "button", title: "Zur Übersicht", "aria-label": "Zur Übersicht", onclick: () => showHome() }, "🏠")),
      h("h2", {}, step.title()),
      step.render(),
      warning,
      h("div", { class: "wizard-nav" },
        draft.step > 0 ? h("button", { class: "big-button plain", type: "button", onclick: () => go(-1) }, "⬅ Zurück") : h("span"),
        last
          ? h("button", { class: "big-button green", type: "button", onclick: save }, "💾 Speichern")
          : h("button", { class: "big-button", type: "button", onclick: () => go(1) }, "Weiter ➡")));
    app.replaceChildren(card);
    window.scrollTo({ top: 0 });
  }

  function go(direction) {
    if (direction > 0) {
      const problem = steps[draft.step].check();
      if (problem) {
        warning.textContent = problem;
        warning.classList.remove("shake");
        void warning.offsetWidth;
        warning.classList.add("shake");
        return;
      }
    }
    draft.step = Math.max(0, Math.min(steps.length - 1, draft.step + direction));
    showStep();
  }

  function renderStory() {
    return h("div", { class: "choice-grid" }, templates.map(template => h("button", {
      class: `choice${draft.template === template.id ? " selected" : ""}`,
      type: "button",
      onclick: () => {
        const changed = draft.template !== template.id;
        draft.template = template.id;
        if (changed) {
          if (template.start && !draft.startName) draft.startName = template.start;
          if (template.end && !draft.endName) draft.endName = template.end;
          draft.pictures = template.pictures.map(item => item === "{who}" ? draft.who || template.who || "🙂" : item);
          draft.touched = {};
        }
        refreshTexts();
        go(1);
      }
    }, h("span", {}, template.emoji), template.label)));
  }

  // A name field with suggestion chips: [name, emoji, person id or null].
  // Picking a person remembers the id in draft[`${field}Id`].
  function nameStep(field, suggestions, placeholder, onPick) {
    const input = h("input", {
      class: "text-input", type: "text", maxLength: 24, value: draft[field], placeholder,
      oninput: () => { draft[field] = input.value; refreshTexts(); saveDraft(); markChips(); }
    });
    const chips = suggestions.map(([name, emoji, id]) => h("button", {
      class: "chip", type: "button",
      onclick: () => {
        draft[field] = name;
        draft[`${field}Id`] = id ?? null;
        input.value = name;
        onPick?.(name, emoji);
        refreshTexts();
        saveDraft();
        markChips();
      }
    }, emoji ? `${emoji} ${name}` : name));
    const markChips = () => chips.forEach((chip, index) => chip.classList.toggle("selected", suggestions[index][0] === draft[field]));
    markChips();
    return h("div", {}, h("div", { class: "chips" }, chips), h("div", { class: "field" }, h("label", { for: input.id = `${field}-input` }, "Oder schreib einen Namen:"), input));
  }

  function renderPerson() {
    return nameStep("person", personSuggestions(fallbackPeople), "z. B. Oma", (name, emoji) => {
      draft.who = emoji;
      const template = templateById(draft.template);
      const slot = template.pictures.indexOf("{who}");
      if (slot >= 0 && draft.pictures.length > slot) draft.pictures[slot] = emoji;
    });
  }

  function renderCaller() {
    return nameStep("caller", [...personSuggestions(fallbackCallers), ...otherCallers.map(name => [name, "", null])], "z. B. Mama");
  }

  function renderPlace(which) {
    const nameKey = `${which}Name`;
    const phrases = which === "start" ? startPlaces : endPlaces;
    const picked = h("p", { class: "picked" });
    const input = h("input", {
      id: `${which}-name`, class: "text-input", type: "text", maxLength: 40, value: draft[nameKey],
      placeholder: which === "start" ? "z. B. beim Badeteich" : "z. B. nach Hause",
      oninput: () => { draft[nameKey] = input.value; refreshTexts(); saveDraft(); markChips(); }
    });
    const chips = phrases.map(phrase => h("button", {
      class: "chip", type: "button",
      onclick: () => { draft[nameKey] = phrase; input.value = phrase; refreshTexts(); saveDraft(); markChips(); }
    }, phrase));
    const markChips = () => chips.forEach(chip => chip.classList.toggle("selected", chip.textContent === draft[nameKey]));
    const placeKey = `${which}PlaceId`;
    const currentPlace = () => {
      const place = Entities.place(draft[placeKey]);
      return place && samePoint(place.location, draft[which]) ? place : null;
    };
    const places = Entities.all().places;
    const placeChips = places.map(place => h("button", {
      class: "chip", type: "button",
      onclick: () => {
        draft[which] = [...place.location];
        draft[placeKey] = place.id;
        if (!draft[nameKey].trim() || draft[`${which}Auto`]) {
          draft[nameKey] = placePhraseFor(place, which);
          draft[`${which}Auto`] = true;
          input.value = draft[nameKey];
        }
        refreshTexts();
        saveDraft();
        updatePicked();
        markChips();
        map.show(place.location);
      }
    }, `${place.emoji} ${place.name}`));
    const markPlaces = () => {
      const selected = currentPlace();
      placeChips.forEach((chip, index) => chip.classList.toggle("selected", places[index] === selected));
    };
    const updatePicked = () => {
      const place = currentPlace();
      const icon = which === "start" ? "🙋" : "🏁";
      Pictures.fill(picked, place ? `${icon} ${place.emoji} ${place.name} ausgewählt!`
        : draft[which] ? `${icon} Ort ausgewählt!` : "👆 Tipp auf einen Ort oder auf die Karte.");
      markPlaces();
    };
    markChips();
    updatePicked();
    const map = createMap({
      help: which === "start" ? "🙋 Tipp auf die Straße, wo die Person wartet" : "🏁 Tipp auf die Straße, wo es hingeht",
      focus: draft[which] || draft.start,
      markers: () => [
        draft.start && { point: draft.start, color: "#ff8171", emoji: "🙋", big: which === "start" },
        draft.end && { point: draft.end, color: "#6cbd8d", emoji: "🏁", big: which === "end" }
      ].filter(Boolean),
      onPick: ({ x, y, street }) => {
        draft[which] = [x, y];
        draft[placeKey] = null;
        if (!draft[nameKey].trim() || draft[`${which}Auto`]) {
          const guess = which === "end" && !draft[nameKey].trim() ? "" : placePhrase(street);
          if (guess) {
            draft[nameKey] = guess;
            draft[`${which}Auto`] = true;
            input.value = guess;
          }
        }
        refreshTexts();
        saveDraft();
        updatePicked();
        markChips();
      }
    });
    input.addEventListener("input", () => { draft[`${which}Auto`] = false; });
    return h("div", { class: "map-step" },
      map,
      h("div", {}, picked,
        places.length ? h("div", { class: "chips" }, placeChips) : null,
        draft.editing ? h("p", { class: "hint" }, "Der Ort steht schon im Text der Mission. Den Text änderst du im letzten Schritt.") : null,
        h("div", { class: "field" }, h("label", { for: input.id }, which === "start" ? "Wie heißt der Ort?" : "Wohin genau?"), input),
        h("div", { class: "chips" }, chips)));
  }

  function renderPictures() {
    const slots = h("div", { class: "slots" });
    const drawSlots = () => slots.replaceChildren(...[0, 1, 2].map(index => {
      const emoji = draft.pictures[index];
      return h("button", {
        class: `slot${emoji ? " filled" : ""}`, type: "button",
        title: emoji ? "Antippen zum Entfernen" : "Leer",
        "aria-label": emoji ? `Bild ${Pictures.label(emoji)} entfernen` : "Leerer Platz",
        onclick: () => { if (emoji) { draft.pictures.splice(index, 1); saveDraft(); drawSlots(); } }
      }, emoji || "");
    }));
    drawSlots();
    const grid = h("div", { class: "emoji-grid" });
    let current = 0;
    const tabs = emojiGroups.map(([name], index) => h("button", {
      class: "tab", type: "button",
      onclick: () => { current = index; drawGrid(); }
    }, name));
    const drawGrid = () => {
      tabs.forEach((tab, index) => tab.classList.toggle("selected", index === current));
      grid.replaceChildren(...emojiGroups[current][1].map(emoji => h("button", {
        type: "button", "aria-label": Pictures.label(emoji),
        onclick: () => {
          if (draft.pictures.length >= 3) draft.pictures.shift();
          draft.pictures.push(emoji);
          saveDraft();
          drawSlots();
        }
      }, emoji)));
    };
    drawGrid();
    return h("div", {}, h("p", { class: "hint" }, "Tipp ein Bild an. Nochmal auf ein Bild oben tippen nimmt es weg."), slots, h("div", { class: "tabs" }, tabs), grid);
  }

  function renderFinish() {
    let playerName = "Hanna";
    try {
      playerName = localStorage.getItem("playerName") || playerName;
    } catch {
      // keep the example name
    }
    const withName = text => text.replaceAll("{name}", playerName);
    const preview = h("div", { class: "phone", "aria-label": "Vorschau im Handy" });
    const drawPreview = () => {
      const caller = draft.caller || "Unbekannte Nummer";
      preview.replaceChildren(h("div", { class: "phone-screen" },
        h("div", { class: "phone-status" }, "● Anruf"),
        h("div", { class: "phone-contact" }, h("span", { class: "phone-avatar" }, caller.charAt(0).toUpperCase()), h("strong", {}, caller)),
        h("div", { class: "phone-bubble" },
          h("div", { class: "phone-picture" }, draft.pictures.join(" ") || "📞"),
          h("b", {}, draft.texts.title),
          h("div", { class: "phone-text" }, h("strong", {}, `Hey ${playerName}!`), " ", withName(draft.texts.description))),
        h("div", { class: "phone-actions" },
          h("span", { class: "no" }, h("i", {}, "✕"), "Ablehnen"),
          h("span", { class: "other" }, h("i", {}, "🔀"), "Andere"),
          h("span", { class: "yes" }, h("i", {}, "📞"), "Abheben"))));
    };
    drawPreview();
    const field = (key, label, multiline) => {
      const props = {
        id: `text-${key}`, class: "text-input", value: draft.texts[key],
        oninput: event => { draft.texts[key] = event.target.value; draft.touched[key] = true; saveDraft(); drawPreview(); }
      };
      const input = multiline ? h("textarea", props) : h("input", { ...props, type: "text", maxLength: 80 });
      if (multiline) input.value = draft.texts[key];
      return h("div", { class: "field" }, h("label", { for: props.id }, label), input);
    };
    const adult = h("details", { class: "adult", open: Boolean(draft.editing) },
      h("summary", {}, "✏️ Für Erwachsene: Texte anpassen"),
      h("p", { class: "placeholder-help" }, "{name} wird im Spiel durch den Namen des Kindes ersetzt, das spielt."),
      field("title", "Titel"),
      field("description", "Auftrag im Handy", true),
      field("pickup", "Nachricht beim Abholen", true),
      field("success", "Nachricht, wenn alles geschafft ist", true));
    return h("div", { class: "finish" }, preview, h("div", {},
      h("p", { class: "hint" }, "So klingelt dein Handy im Spiel. Gefällt es dir? Dann tipp auf Speichern!"),
      adult));
  }

  async function save() {
    const problem = checkFinish();
    if (problem) {
      warning.textContent = problem;
      return;
    }
    const mission = draftToMission();
    try {
      const key = await store.save(draft.editing?.key, mission);
      const wasEditing = Boolean(draft.editing);
      clearDraft();
      showDone(key, mission, wasEditing);
    } catch (error) {
      warning.textContent = `Speichern hat nicht geklappt: ${error.message}`;
    }
  }

  function showDone(key, mission, wasEditing) {
    const where = store.mode === "api" ? `Gespeichert als missions/${key}.` : "Gespeichert in diesem Browser.";
    app.replaceChildren(h("section", { class: "card done" },
      h("div", { class: "big-emoji" }, "🎉"),
      h("h1", {}, wasEditing ? "Mission geändert!" : "Super, deine Mission ist fertig!"),
      h("p", { class: "hint" }, `${mission.picture || ""} ${mission.title} – ${where}`),
      h("div", { class: "actions" },
        h("button", { class: "big-button green", type: "button", onclick: () => tryInGame(key) }, "🎮 Gleich ausprobieren"),
        h("button", { class: "big-button", type: "button", onclick: startNew }, "➕ Noch eine"),
        h("button", { class: "big-button plain", type: "button", onclick: () => showHome() }, "🏠 Übersicht"),
        store.mode === "browser" ? h("button", { class: "big-button plain", type: "button", onclick: () => download(mission) }, "⬇ Herunterladen") : null)));
  }

  // ----- People and places (data/persons.json, data/places.json) -----

  const canEditEntities = () => store.mode === "api";

  function entityNotice() {
    return canEditEntities() ? null : h("p", { class: "notice" },
      "Personen und Orte lassen sich nur bearbeiten, wenn der Editor lokal läuft: ",
      h("code", {}, "uv run scripts/mission_editor.py"));
  }

  // Titles of the missions that use a person or place, so it is not deleted by accident.
  const usedIn = test => missionList.filter(({ mission }) => test(mission)).map(({ mission }) => `„${mission.title}“`);
  const personUses = id => usedIn(mission => mission.caller === id || mission.person === id);
  const placeUses = id => usedIn(mission => mission.mission_location === id || mission.mission_end === id);

  function uniqueId(name, taken) {
    const base = name.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
      .replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30) || "neu";
    let id = base;
    for (let n = 2; taken.includes(id); n++) id = `${base}_${n}`;
    return id;
  }

  async function saveEntities(persons, places, tab, message, warningElement) {
    try {
      const response = await fetch("api/entities", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persons, places })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
      Entities.set(persons, places);
      showHome(message, tab);
    } catch (error) {
      warningElement.textContent = `Speichern hat nicht geklappt: ${error.message}`;
    }
  }

  function entityTile(editable, onclick, ...children) {
    return h(editable ? "button" : "div", {
      class: "mission-tile", type: editable ? "button" : undefined, onclick: editable ? onclick : undefined,
      title: editable ? "Bearbeiten" : undefined
    }, ...children);
  }

  function personsHome() {
    const { persons, places } = Entities.all();
    const editable = canEditEntities();
    return [
      entityNotice(),
      h("div", { class: "home-head" },
        h("h1", {}, "Personen"),
        editable ? h("button", { class: "big-button green", type: "button", onclick: () => showPersonForm(null) }, "➕ Neue Person") : null),
      persons.length ? null : h("p", { class: "hint" }, "Noch keine Personen."),
      h("div", { class: "mission-grid" }, persons.map(person => {
        const home = places.find(place => place.home_of.includes(person.id));
        const fullName = [person.first_name, person.last_name].filter(Boolean).join(" ");
        return entityTile(editable, () => showPersonForm(person.id),
          h("span", { class: "pic" }, person.emoji || "🙂"),
          h("strong", {}, Entities.personName(person)),
          h("small", {}, Number.isInteger(person.age) ? `${fullName}, ${person.age} Jahre` : fullName),
          h("small", {}, home ? `${home.emoji} wohnt: ${home.name}` : "🏠 kein Wohnort"));
      }))
    ];
  }

  function placesHome() {
    const { persons, places } = Entities.all();
    const editable = canEditEntities();
    const name = id => {
      const person = persons.find(item => item.id === id);
      return person ? `${person.emoji} ${Entities.personName(person)}` : id;
    };
    return [
      entityNotice(),
      h("div", { class: "home-head" },
        h("h1", {}, "Orte"),
        editable ? h("button", { class: "big-button green", type: "button", onclick: () => showPlaceForm(null) }, "➕ Neuer Ort") : null),
      places.length ? null : h("p", { class: "hint" }, "Noch keine Orte."),
      h("div", { class: "mission-grid" }, places.map(place => entityTile(editable, () => showPlaceForm(place.id),
        h("span", { class: "pic" }, place.emoji || "📍"),
        h("strong", {}, place.name),
        h("small", {}, place.home_of.length ? `🏠 ${place.home_of.map(name).join(", ")}` : "")))
      )
    ];
  }

  // A text field bound to data[key].
  function entityField(data, key, label, props = {}) {
    const input = h("input", {
      id: `entity-${key}`, class: "text-input", type: "text", maxLength: 40, ...props, value: data[key] ?? "",
      oninput: () => { data[key] = input.value; }
    });
    return { input, element: h("div", { class: "field" }, h("label", { for: input.id }, label), input) };
  }

  // Emoji field with suggestions from the picker groups. With `faces`, a
  // button opens the face builder below the form (returned as `builder`).
  function emojiField(data, groups, { faces = false } = {}) {
    const field = entityField(data, "emoji", "Bild", { maxLength: 32, class: "text-input emoji-input" });
    const preview = h("span", { class: "emoji-preview", "aria-hidden": "true" });
    const showPreview = () => Pictures.fill(preview, Pictures.isToken(data.emoji) ? data.emoji : "");
    const setEmoji = emoji => { data.emoji = emoji; field.input.value = emoji; showPreview(); };
    field.input.addEventListener("input", showPreview);
    field.element.append(preview);
    showPreview();
    const suggestions = emojiGroups.filter(([name]) => groups.includes(name)).flatMap(([, list]) => list);
    const grid = h("div", { class: "emoji-grid small" }, suggestions.map(emoji => h("button", {
      type: "button", "aria-label": Pictures.label(emoji),
      onclick: () => { setEmoji(emoji); builder.replaceChildren(); }
    }, emoji)));
    const builder = h("div", { class: "face-builder-wrap" });
    if (!faces) return { element: h("div", {}, field.element, grid), builder };
    const openBuilder = () => {
      builder.replaceChildren(faceBuilder(data.emoji, setEmoji, () => builder.replaceChildren()));
      if (!Faces.isToken(data.emoji)) setEmoji(Faces.toToken(Faces.defaults));
      builder.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const button = h("button", { class: "big-button face-button", type: "button", onclick: openBuilder }, "🎨 Gesicht selber bauen");
    return { element: h("div", {}, field.element, button, grid), builder };
  }

  // ----- Face builder -----

  // [key, tab label, kind]: kind "faces" shows small faces, "colors" swatches.
  const faceTabs = [
    ["skin", "🖐️ Haut", "colors"],
    ["hair", "💇 Frisur", "faces"],
    ["hairColor", "🎨 Haarfarbe", "colors"],
    ["eyes", "👀 Augen", "colors"],
    ["glasses", "👓 Brille", "faces"],
    ["beard", "🧔 Bart", "faces"],
    ["shirt", "👕 Kleidung", "faces"],
    ["shirtColor", "🖍️ Kleiderfarbe", "colors"],
    ["hat", "👑 Auf dem Kopf", "faces"],
    ["toy", "🧸 Spielzeug", "faces"],
    ["extras", "✨ Extras", "faces"]
  ];
  const faceOptions = {
    skin: Faces.options.skins, hair: Faces.options.hairStyles, hairColor: Faces.options.hairColors,
    eyes: Faces.options.eyeColors, glasses: Faces.options.glassesList, beard: Faces.options.beards,
    shirt: Faces.options.shirts, shirtColor: Faces.options.shirtColors, hat: Faces.options.hats,
    toy: Faces.options.toys, extras: Faces.options.extras
  };

  // Big preview plus one tab per part. Every change calls onChange(token).
  function faceBuilder(token, onChange, onClose) {
    let face = Faces.fromToken(token) || { ...Faces.defaults, extras: [] };
    let tab = "hair";
    const big = h("img", { class: "face-big", alt: "Dein Gesicht" });
    const tabs = h("div", { class: "tabs" });
    const grid = h("div", { class: "face-grid" });

    const swatch = ([, , value]) => Array.isArray(value) ? value[0] : value;
    const isSelected = (key, value) => key === "extras" ? face.extras.includes(value) : face[key] === value;
    const variant = (key, value) => key === "extras"
      ? { ...face, extras: face.extras.includes(value) ? face.extras : [...face.extras, value] }
      : { ...face, [key]: value };

    function choose(key, value) {
      if (key === "extras") {
        face = { ...face, extras: face.extras.includes(value) ? face.extras.filter(item => item !== value) : [...face.extras, value] };
      } else {
        face = { ...face, [key]: value };
      }
      render();
      onChange(Faces.toToken(face));
    }

    function render() {
      big.src = Faces.src(face);
      tabs.replaceChildren(...faceTabs.map(([key, label]) => h("button", {
        class: `tab${key === tab ? " selected" : ""}`, type: "button", onclick: () => { tab = key; render(); }
      }, label)));
      const [, , kind] = faceTabs.find(([key]) => key === tab);
      grid.replaceChildren(...faceOptions[tab].map(option => {
        const [value, label] = option;
        const look = kind === "colors"
          ? h("span", { class: "swatch", style: `background:${swatch(option)}` })
          : h("img", { src: Faces.src(variant(tab, value)), alt: "" });
        return h("button", {
          class: `face-option${isSelected(tab, value) ? " selected" : ""}`, type: "button",
          "aria-pressed": String(isSelected(tab, value)), onclick: () => choose(tab, value)
        }, look, h("small", {}, label));
      }));
    }
    render();

    return h("section", { class: "face-builder" },
      h("div", { class: "face-stage" },
        big,
        h("button", { class: "big-button plain", type: "button", onclick: () => { face = Faces.random(); render(); onChange(Faces.toToken(face)); } }, "🎲 Zufall"),
        h("button", { class: "big-button green", type: "button", onclick: onClose }, "✅ Fertig")),
      h("div", { class: "face-panel" }, h("h3", {}, "Bau dein Gesicht!"), tabs, grid));
  }

  // Chips where one (single) or several (multiple) can be selected.
  function choiceChips(options, selected, multiple, onChange) {
    let current = multiple ? new Set(selected) : selected;
    const chips = options.map(([value, label]) => h("button", {
      class: "chip", type: "button",
      onclick: () => {
        if (multiple) current.has(value) ? current.delete(value) : current.add(value);
        else current = value;
        mark();
        onChange(multiple ? [...current] : current);
      }
    }, label));
    const mark = () => chips.forEach((chip, index) => chip.classList.toggle("selected",
      multiple ? current.has(options[index][0]) : options[index][0] === current));
    mark();
    return h("div", { class: "chips" }, chips);
  }

  function entityCard(title, tab, content, onSave, deleteButton, warningElement) {
    app.replaceChildren(h("section", { class: "card" },
      h("div", { class: "wizard-top" },
        h("h2", {}, title),
        h("button", { class: "icon-button close", type: "button", title: "Zur Übersicht", "aria-label": "Zur Übersicht", onclick: () => showHome(undefined, tab) }, "🏠")),
      content,
      warningElement,
      h("div", { class: "wizard-nav" },
        h("button", { class: "big-button plain", type: "button", onclick: () => showHome(undefined, tab) }, "⬅ Abbrechen"),
        h("div", { class: "nav-right" }, deleteButton,
          h("button", { class: "big-button green", type: "button", onclick: onSave }, "💾 Speichern")))));
    window.scrollTo({ top: 0 });
  }

  // Delete button, or a hint why it cannot be deleted.
  function deleteControl(uses, what, onDelete) {
    if (uses.length) {
      return h("span", { class: "used-hint" }, `🔒 ${what} kommt in ${uses.length === 1 ? "einer Mission" : `${uses.length} Missionen`} vor: ${uses.join(", ")}`);
    }
    return h("button", { class: "big-button danger", type: "button", onclick: onDelete }, "🗑 Löschen");
  }

  function showPersonForm(id) {
    const { persons, places } = Entities.all();
    const existing = persons.find(person => person.id === id) || null;
    const data = { first_name: "", last_name: "", nickname: "", emoji: "", ...existing, age: existing?.age ?? "" };
    let homeId = places.find(place => place.home_of.includes(id))?.id ?? "";
    const warningElement = h("p", { class: "warning", role: "alert" });
    const without = personId => places.map(place => ({ ...place, home_of: place.home_of.filter(other => other !== personId) }));

    const save = () => {
      const firstName = data.first_name.trim();
      const nickname = data.nickname.trim();
      const emoji = data.emoji.trim();
      const ageText = String(data.age).trim();
      const age = ageText === "" ? null : Number(ageText);
      if (!firstName) return void (warningElement.textContent = "Wie heißt die Person mit Vornamen?");
      if (!emoji) return void (warningElement.textContent = "Such ein Bild für die Person aus!");
      if (age !== null && !(Number.isInteger(age) && age >= 0 && age <= 150)) return void (warningElement.textContent = "Das Alter muss eine Zahl von 0 bis 150 sein.");
      const personId = existing?.id ?? uniqueId(nickname || firstName, persons.map(person => person.id));
      const home = places.find(place => place.id === homeId) || null;
      const person = { id: personId, first_name: firstName, last_name: data.last_name.trim() };
      if (nickname) person.nickname = nickname;
      Object.assign(person, { age, emoji, home: home ? home.location : null });
      const newPersons = existing ? persons.map(item => item.id === personId ? person : item) : [...persons, person];
      const newPlaces = without(personId).map(place => place.id === homeId ? { ...place, home_of: [...place.home_of, personId] } : place);
      saveEntities(newPersons, newPlaces, "persons", `✅ ${person.emoji} ${Entities.personName(person)} gespeichert.`, warningElement);
    };

    const remove = () => {
      if (!confirm(`${Entities.personName(existing)} wirklich löschen?`)) return;
      saveEntities(persons.filter(person => person.id !== id), without(id), "persons", "🗑 Person gelöscht.", warningElement);
    };

    const picture = emojiField(data, ["Menschen", "Gesichter", "Tiere"], { faces: true });
    const content = h("div", { class: "entity-form" },
      h("div", {},
        entityField(data, "first_name", "Vorname").element,
        entityField(data, "last_name", "Nachname").element,
        entityField(data, "nickname", "So heißt die Person im Spiel (z. B. Mama, Opa) – leer lassen für den Vornamen").element,
        entityField(data, "age", "Alter", { type: "number", min: 0, max: 150, inputMode: "numeric" }).element,
        h("div", { class: "field" }, h("label", {}, "Wohnt bei"),
          choiceChips([["", "🚫 kein Wohnort"], ...places.map(place => [place.id, `${place.emoji} ${place.name}`])], homeId, false, value => { homeId = value; }))),
      picture.element,
      picture.builder);
    entityCard(existing ? `${existing.emoji} ${Entities.personName(existing)} bearbeiten` : "Neue Person", "persons", content, save,
      existing ? deleteControl(personUses(id), "Diese Person", remove) : null, warningElement);
  }

  function showPlaceForm(id) {
    const { persons, places } = Entities.all();
    const existing = places.find(place => place.id === id) || null;
    const data = { name: "", emoji: "", ...existing };
    let location = existing?.location ?? null;
    let residents = existing ? [...existing.home_of] : [];
    const warningElement = h("p", { class: "warning", role: "alert" });
    const picked = h("p", { class: "picked" });
    const updatePicked = () => { picked.textContent = location ? "📍 Ort ausgewählt!" : "👆 Tipp auf die Karte, wo der Ort ist."; };
    updatePicked();

    // Residents of this place get its location as home; former residents have no home any more.
    const withResidents = (point, list) => persons.map(person => {
      if (list.includes(person.id)) return { ...person, home: point };
      if (existing?.home_of.includes(person.id)) return { ...person, home: null };
      return person;
    });

    const save = () => {
      const name = data.name.trim();
      const emoji = data.emoji.trim();
      if (!name) return void (warningElement.textContent = "Wie heißt der Ort?");
      if (!emoji) return void (warningElement.textContent = "Such ein Bild für den Ort aus!");
      if (!location) return void (warningElement.textContent = "Tipp auf die Karte, wo der Ort ist!");
      const placeId = existing?.id ?? uniqueId(name, places.map(place => place.id));
      const point = location.map(value => Math.round(value * 10) / 10);
      const place = { id: placeId, name, emoji, location: point, home_of: residents };
      const others = places.filter(item => item.id !== placeId)
        .map(item => ({ ...item, home_of: item.home_of.filter(personId => !residents.includes(personId)) }));
      const newPlaces = existing ? places.map(item => item.id === placeId ? place : others.find(other => other.id === item.id)) : [...others, place];
      saveEntities(withResidents(point, residents), newPlaces, "places", `✅ ${emoji} ${name} gespeichert.`, warningElement);
    };

    const remove = () => {
      if (!confirm(`${existing.name} wirklich löschen?`)) return;
      saveEntities(withResidents(null, []), places.filter(place => place.id !== id), "places", "🗑 Ort gelöscht.", warningElement);
    };

    const map = createMap({
      help: "📍 Tipp auf die Straße, wo der Ort ist",
      focus: location,
      markers: () => location ? [{ point: location, color: "#ffd45e", emoji: data.emoji.trim() || "📍", big: true }] : [],
      onPick: ({ x, y }) => { location = [x, y]; updatePicked(); }
    });
    const content = h("div", { class: "map-step" },
      map,
      h("div", {},
        picked,
        entityField(data, "name", "Name des Orts").element,
        h("div", { class: "field" }, h("label", {}, "Wer wohnt hier?"),
          choiceChips(persons.map(person => [person.id, `${person.emoji} ${Entities.personName(person)}`]), residents, true, value => { residents = value; }),
          h("p", { class: "hint" }, "Wer schon woanders wohnt, zieht hierher um.")),
        emojiField(data, ["Orte", "Gebäude", "Dinge"]).element));
    entityCard(existing ? `${existing.emoji} ${existing.name} bearbeiten` : "Neuer Ort", "places", content, save,
      existing ? deleteControl(placeUses(id), "Dieser Ort", remove) : null, warningElement);
  }

  // ----- Map picker -----

  const roadSegments = [];
  for (const road of MAP_DATA.roads) {
    for (let i = 1; i < road.p.length; i++) {
      const [x1, y1] = road.p[i - 1];
      const [x2, y2] = road.p[i];
      if (x1 === x2 && y1 === y2) continue;
      if ([x1, x2].every(x => x < 0 || x > world.width) || [y1, y2].every(y => y < 0 || y > world.height)) continue;
      roadSegments.push({ x1, y1, x2, y2, name: road.name || "" });
    }
  }

  // Nearest point on a street, plus the nearest street name (unnamed paths are common).
  function snapToRoad(x, y) {
    let best = null;
    let named = null;
    for (const segment of roadSegments) {
      const dx = segment.x2 - segment.x1;
      const dy = segment.y2 - segment.y1;
      const t = Math.max(0, Math.min(1, ((x - segment.x1) * dx + (y - segment.y1) * dy) / (dx * dx + dy * dy)));
      const px = segment.x1 + t * dx;
      const py = segment.y1 + t * dy;
      const distance = Math.hypot(x - px, y - py);
      if (!best || distance < best.distance) best = { x: px, y: py, distance };
      if (segment.name && (!named || distance < named.distance)) named = { name: segment.name, distance };
    }
    const inside = best && best.x >= 0 && best.x <= world.width && best.y >= 0 && best.y <= world.height;
    return inside ? { x: best.x, y: best.y, street: named && named.distance < 80 ? named.name : "" } : null;
  }

  const roadWidth = type => type === "primary" || type === "secondary" ? 24 : type === "tertiary" || type === "unclassified" ? 19 : type === "track" || type === "service" ? 10 : 16;
  const areaColors = {
    water: "#9bdde3", wood: "#a6d68d", forest: "#a6d68d", farmland: "#f0eab6", meadow: "#c9eaa0",
    grass: "#c9eaa0", cemetery: "#b8dc98", park: "#bce59d", pitch: "#9bd795"
  };
  const roofs = ["#f39983", "#f6bb85", "#f5d385", "#e99191", "#d8a5c9", "#a9cddd"];

  // markers(): [{ point, color, emoji, big }], drawn on top.
  function createMap({ help, focus, markers, onPick }) {
    const canvas = h("canvas", { "aria-label": "Karte von Langenlebarn: tippe auf eine Straße" });
    const box = h("div", { class: "map-box" }, canvas,
      h("div", { class: "map-help" }, help),
      h("div", { class: "map-zoom" },
        h("button", { type: "button", "aria-label": "Herauszoomen", onclick: () => zoom(1 / 1.4) }, "−"),
        h("button", { type: "button", "aria-label": "Hineinzoomen", onclick: () => zoom(1.4) }, "+")));
    const ctx = canvas.getContext("2d");
    const view = { x: world.width / 2, y: world.height / 2, scale: 0 };
    let width = 0;
    let height = 0;

    if (focus) {
      view.x = focus[0];
      view.y = focus[1];
    }

    const path = (points, close) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      if (close) ctx.closePath();
    };

    // A big pin drawn in screen pixels, so it stays sharp at every zoom.
    function marker(point, color, emoji, big) {
      const x = width / 2 + (point[0] - view.x) * view.scale;
      const y = height / 2 + (point[1] - view.y) * view.scale;
      const radius = big ? 20 : 14;
      ctx.save();
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      ctx.fillStyle = "#294c6255";
      ctx.beginPath();
      ctx.ellipse(x, y, radius * 0.5, radius * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.strokeStyle = "#294c62";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y - radius * 1.9, radius, Math.PI * 0.68, Math.PI * 2.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = `${radius * 1.05}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const picture = Pictures.image(emoji);
      if (!picture) ctx.fillText(emoji, x, y - radius * 1.9 + 1);
      else if (picture.complete) ctx.drawImage(picture, x - radius * 0.8, y - radius * 2.7, radius * 1.6, radius * 1.6);
      else picture.addEventListener("load", draw, { once: true });
      ctx.restore();
    }

    function draw() {
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      ctx.fillStyle = "#d6edac";
      ctx.fillRect(0, 0, width, height);
      ctx.translate(width / 2, height / 2);
      ctx.scale(view.scale, view.scale);
      ctx.translate(-view.x, -view.y);
      for (const area of MAP_DATA.areas) {
        path(area.p, true);
        ctx.fillStyle = areaColors[area.type] || "#d4e5b3";
        ctx.fill();
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const points of MAP_DATA.waterways) {
        path(points);
        ctx.strokeStyle = "#79cbd7";
        ctx.lineWidth = 10;
        ctx.stroke();
      }
      for (const [color, extra] of [["#9eb995", 3], ["#fff8e4", 0]]) {
        for (const road of MAP_DATA.roads) {
          path(road.p);
          ctx.strokeStyle = color === "#fff8e4" && road.type === "primary" ? "#ffedbb" : color;
          ctx.lineWidth = roadWidth(road.type) + extra;
          ctx.stroke();
        }
      }
      MAP_DATA.buildings.forEach((points, index) => {
        path(points, true);
        ctx.fillStyle = roofs[index % roofs.length];
        ctx.fill();
      });
      // Places of the other missions, faint, so the child sees what exists.
      ctx.fillStyle = "#395c7055";
      for (const { mission } of missionList) {
        for (const point of [mission.mission_location, mission.mission_end].map(Entities.point)) {
          if (!Array.isArray(point)) continue;
          ctx.beginPath();
          ctx.arc(point[0], point[1], 5 / view.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const item of markers()) marker(item.point, item.color, item.emoji, item.big);
    }

    function clampView() {
      const minScale = Math.min(width / world.width, height / world.height);
      view.scale = Math.max(minScale, Math.min(6, view.scale));
      view.x = Math.max(0, Math.min(world.width, view.x));
      view.y = Math.max(0, Math.min(world.height, view.y));
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * devicePixelRatio);
      canvas.height = Math.round(height * devicePixelRatio);
      if (!view.scale) view.scale = focus ? 1.2 : Math.min(width / world.width, height / world.height) * 2.2;
      clampView();
      draw();
    }

    function zoom(factor, screenX = width / 2, screenY = height / 2) {
      const worldX = view.x + (screenX - width / 2) / view.scale;
      const worldY = view.y + (screenY - height / 2) / view.scale;
      view.scale *= factor;
      clampView();
      view.x = worldX - (screenX - width / 2) / view.scale;
      view.y = worldY - (screenY - height / 2) / view.scale;
      clampView();
      draw();
    }

    // Drag to move, tap to pick.
    let drag = null;
    canvas.addEventListener("pointerdown", event => {
      canvas.setPointerCapture(event.pointerId);
      drag = { x: event.clientX, y: event.clientY, viewX: view.x, viewY: view.y, moved: false };
    });
    canvas.addEventListener("pointermove", event => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) > 6) drag.moved = true;
      if (!drag.moved) return;
      view.x = drag.viewX - dx / view.scale;
      view.y = drag.viewY - dy / view.scale;
      clampView();
      draw();
    });
    canvas.addEventListener("pointerup", event => {
      if (drag && !drag.moved) {
        const rect = canvas.getBoundingClientRect();
        const x = view.x + (event.clientX - rect.left - width / 2) / view.scale;
        const y = view.y + (event.clientY - rect.top - height / 2) / view.scale;
        const point = snapToRoad(x, y);
        if (point) {
          onPick(point);
          draw();
        }
      }
      drag = null;
    });
    canvas.addEventListener("pointercancel", () => { drag = null; });
    canvas.addEventListener("wheel", event => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoom(event.deltaY < 0 ? 1.2 : 1 / 1.2, event.clientX - rect.left, event.clientY - rect.top);
    }, { passive: false });

    // Move the view to a point (e.g. after picking a known place).
    box.show = point => {
      view.x = point[0];
      view.y = point[1];
      if (!width) return;
      view.scale = Math.max(view.scale, 1.2);
      clampView();
      draw();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(box);
    return box;
  }

  // ----- Start -----

  (async () => {
    await Promise.all([store.detect(), Entities.load()]);
    storageBadge.textContent = store.mode === "api" ? "📁 Speichert in den missions-Ordner" : "💻 Speichert nur in diesem Browser";
    storageBadge.classList.toggle("browser", store.mode === "browser");
    showHome();
  })();
})();

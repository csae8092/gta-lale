// Faces built from parts (skin, hair, eyes, clothes, hat, toy …) in the same
// flat 64×64 style as the pictures from scripts/build_pictures.py.
//
// A face is stored as a short token, e.g. ":gesicht_0a3200510000:", wherever
// an emoji can go (the "emoji" of a person, a mission "picture"). Every
// character after "gesicht_" is the position of the chosen option in one of
// the lists below (base 36), the last two characters are the extras as bits.
// So: only ever APPEND options to these lists, never reorder or remove them,
// or saved faces change.
const Faces = (() => {
  "use strict";

  const INK = "#3a2a20";

  // [value, German label, extra data]
  const skins = [
    ["hell", "Hell", ["#f7c9a0", "#f2b98d"]],
    ["rosa", "Rosa", ["#fbd3c0", "#f2bca6"]],
    ["mittel", "Mittel", ["#e0a878", "#d29466"]],
    ["oliv", "Oliv", ["#c98e5d", "#b97c4c"]],
    ["dunkel", "Dunkel", ["#8d5a3b", "#7a4b30"]],
    ["sehrdunkel", "Sehr dunkel", ["#6b412a", "#5a3522"]]
  ];
  const hairStyles = [
    ["kurz", "Kurz"],
    ["stachel", "Strubbelig"],
    ["locken", "Kurze Locken"],
    ["afro", "Große Locken"],
    ["schulter", "Schulterlang"],
    ["lang", "Lang"],
    ["dutt", "Dutt"],
    ["pferdeschwanz", "Pferdeschwanz"],
    ["zoepfe", "Zöpfe"],
    ["zwei_zoepfe_hoch", "Zwei Knödel"],
    ["glatze", "Halbglatze"],
    ["glatze_ganz", "Keine Haare"],
    ["baby", "Babylocke"],
    ["sehrlang", "Sehr lang"]
  ];
  const hairColors = [
    ["blond", "Blond", "#f2c94c"],
    ["braun", "Braun", "#7a4a26"],
    ["dunkel", "Dunkelbraun", "#3b2a20"],
    ["schwarz", "Schwarz", "#1f1a17"],
    ["rot", "Rot", "#c8552b"],
    ["grau", "Grau", "#b9b9b9"],
    ["weiss", "Weiß", "#ececec"],
    ["rosa", "Rosa", "#ff8fc8"],
    ["blau", "Blau", "#5b8def"],
    ["lila", "Lila", "#9b6bd6"],
    ["gruen", "Grün", "#45b36b"],
    ["hellblond", "Hellblond", "#fbe39a"]
  ];
  const eyeColors = [
    ["dunkel", "Dunkel", INK],
    ["braun", "Braun", "#8a5a2b"],
    ["blau", "Blau", "#3d8fe0"],
    ["gruen", "Grün", "#3fa65a"],
    ["grau", "Grau", "#8a97a6"],
    ["haselnuss", "Haselnuss", "#b5842f"]
  ];
  const beards = [
    ["kein", "Kein Bart"],
    ["schnurrbart", "Schnurrbart"],
    ["vollbart", "Vollbart"]
  ];
  const glassesList = [
    ["keine", "Keine Brille"],
    ["brille", "Brille"],
    ["sonnenbrille", "Sonnenbrille"],
    ["herzbrille", "Herzbrille"]
  ];
  const shirts = [
    ["tshirt", "T-Shirt"],
    ["kragen", "Hemd"],
    ["krawatte", "Krawatte"],
    ["kleid", "Kleid"],
    ["latzhose", "Latzhose"],
    ["strampler", "Strampler"],
    ["kittel", "Arztkittel"],
    ["kochjacke", "Kochjacke"],
    ["warnweste", "Warnweste"],
    ["uniform", "Uniform"],
    ["feuerwehr", "Feuerwehr"],
    ["post", "Post"],
    ["prinzessin", "Prinzessinnenkleid"],
    ["streifen", "Ringelshirt"]
  ];
  const shirtColors = [
    ["blau", "Blau", "#2f6fd6"],
    ["rot", "Rot", "#e8463a"],
    ["gruen", "Grün", "#2fa36b"],
    ["gelb", "Gelb", "#ffc21a"],
    ["orange", "Orange", "#ff8a3d"],
    ["rosa", "Rosa", "#ff6fa8"],
    ["lila", "Lila", "#8e5bd6"],
    ["tuerkis", "Türkis", "#2fb4a5"],
    ["hellblau", "Hellblau", "#8fd3ff"],
    ["grau", "Grau", "#5b6470"],
    ["dunkelblau", "Dunkelblau", "#3d4b63"],
    ["weiss", "Weiß", "#f4f4f4"]
  ];
  const hats = [
    ["kein", "Nichts"],
    ["kappe", "Kappe"],
    ["krone", "Krone"],
    ["haube", "Haube"],
    ["stroh", "Strohhut"],
    ["koch", "Kochmütze"],
    ["polizei", "Polizeimütze"],
    ["feuerwehr", "Feuerwehrhelm"],
    ["bau", "Bauhelm"],
    ["post", "Postkappe"],
    ["zauberhut", "Zauberhut"],
    ["weihnachtsmuetze", "Weihnachtsmütze"],
    ["blumenkranz", "Blumenkranz"],
    ["einhorn", "Einhorn-Haarreif"],
    ["diadem", "Diadem"],
    ["piratenhut", "Piratenhut"],
    ["katzenohren", "Katzenohren"],
    ["kopfhoerer", "Kopfhörer"]
  ];
  const toys = [
    ["kein", "Nichts"],
    ["teddy", "Teddy"],
    ["ball", "Ball"],
    ["luftballon", "Luftballon"],
    ["eis", "Eis"],
    ["zauberstab", "Zauberstab"],
    ["lolli", "Lolli"],
    ["auto", "Spielzeugauto"],
    ["blume", "Blume"],
    ["buch", "Buch"],
    ["einhorn", "Kuscheleinhorn"],
    ["schwert", "Holzschwert"],
    ["geschenk", "Geschenk"],
    ["fussball", "Fußball"]
  ];
  const extras = [
    ["freckles", "Sommersprossen"],
    ["cheeks", "Rote Backen"],
    ["earrings", "Ohrringe"],
    ["bow", "Schleife"],
    ["lipstick", "Lippenstift"],
    ["wrinkles", "Falten"],
    ["tongue", "Zunge raus"],
    ["lashes", "Wimpern"]
  ];

  // Order of the token characters. Append new parts at the end only.
  const parts = [
    ["skin", skins], ["hair", hairStyles], ["hairColor", hairColors], ["eyes", eyeColors],
    ["beard", beards], ["glasses", glassesList], ["shirt", shirts], ["shirtColor", shirtColors],
    ["hat", hats], ["toy", toys]
  ];

  const defaults = {
    skin: "hell", hair: "kurz", hairColor: "braun", eyes: "dunkel", beard: "kein", glasses: "keine",
    shirt: "tshirt", shirtColor: "blau", hat: "kein", toy: "kein", extras: []
  };

  const lookup = (list, value) => list.find(item => item[0] === value) || list[0];

  // ----- Token <-> face -----

  const tokenPattern = /^:gesicht_([0-9a-z]+):$/;
  const isToken = token => tokenPattern.test(String(token).trim());

  function toToken(face) {
    const spec = { ...defaults, ...face };
    let code = parts.map(([key, list]) => Math.max(0, list.findIndex(item => item[0] === spec[key])).toString(36)).join("");
    const bits = extras.reduce((sum, [key], index) => spec.extras.includes(key) ? sum | (1 << index) : sum, 0);
    code += bits.toString(36).padStart(2, "0");
    return `:gesicht_${code}:`;
  }

  function fromToken(token) {
    const match = tokenPattern.exec(String(token).trim());
    if (!match) return null;
    const code = match[1];
    const face = { ...defaults, extras: [] };
    parts.forEach(([key, list], index) => {
      const position = parseInt(code[index] ?? "0", 36);
      face[key] = (list[position] || list[0])[0];
    });
    const bits = parseInt(code.slice(parts.length, parts.length + 2) || "0", 36);
    face.extras = extras.filter((_, index) => bits & (1 << index)).map(([key]) => key);
    return face;
  }

  // ----- Drawing -----

  const circles = (list, r, color) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`).join("");

  function hairBack(style, color) {
    switch (style) {
      case "lang": return `<path d="M14 30c0-14 8-21 18-21s18 7 18 21v15c0 3-4 4-8 3H22c-4 1-8 0-8-3z" fill="${color}"/>`;
      case "sehrlang": return `<path d="M13 30c0-14 8-21 19-21s19 7 19 21v26c0 3-4 4-8 3H21c-4 1-8 0-8-3z" fill="${color}"/>`;
      case "schulter": return `<path d="M15 30c0-13 7-20 17-20s17 7 17 20v8c0 3-3 4-6 3H21c-3 1-6 0-6-3z" fill="${color}"/>`;
      case "locken": return circles([[16, 34], [15, 26], [18, 18], [24, 12], [32, 10], [40, 12], [46, 18], [49, 26], [48, 34]], 6, color);
      case "afro": return `<circle cx="32" cy="24" r="20" fill="${color}"/>`;
      case "dutt": return `<circle cx="32" cy="9" r="6.5" fill="${color}"/>`;
      case "pferdeschwanz": return `<path d="M44 16c8 0 11 8 9 18c-1 5-4 8-6 9c1-6 0-12-5-17z" fill="${color}"/>`;
      case "zoepfe": return [14.5, 49.5].flatMap(x => [32, 38, 44].map(y => [x, y])).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${color}"/>`).join("") +
        circles([[14.5, 48.5], [49.5, 48.5]], 2, "#e8463a");
      case "zwei_zoepfe_hoch": return circles([[14, 15], [50, 15]], 6, color);
      default: return "";
    }
  }

  function hairFront(style, color) {
    const fringe = `<path d="M16.5 29c-1.5-12 5.5-19.5 15.5-19.5S49 17 47.5 29c-1.5-3-2.5-6-3.5-8c-6 2-18 2-24-1c-1 3-2 6-3.5 9z" fill="${color}"/>`;
    const side = `<path d="M16.5 29c-1.5-12 5.5-19.5 15.5-19.5S49 17 47.5 29c-1-4-2-7-4-9c-8 1-15-1-19-5c-2 5-5 10-7.5 14z" fill="${color}"/>`;
    const tight = `<path d="M16.5 28c-1-11 6-17.5 15.5-17.5S48.5 17 47.5 28c-3-6-8-9-15.5-9s-12.5 3-15.5 9z" fill="${color}"/>`;
    switch (style) {
      case "kurz": case "schulter": case "zwei_zoepfe_hoch": return fringe;
      case "lang": case "sehrlang": return side;
      case "dutt": case "pferdeschwanz": return tight;
      case "zoepfe": return `<path d="M16.5 29c-1.5-12 5.5-19.5 15.5-19.5S49 17 47.5 29c-3-6-8-9-15.5-9s-12.5 3-15.5 9z" fill="${color}"/><path d="M32 10v9" stroke="${INK}" stroke-opacity=".25" stroke-width="1.2"/>`;
      case "stachel": return `<path d="M17 26l-1-9 5 3 2-9 4 6 5-8 4 8 4-6 2 9 5-3-1 9c-4-4-9-6-15-6s-11 2-15 6z" fill="${color}"/>`;
      case "locken": return circles([[19, 20], [24, 15], [30, 13], [36, 13], [41, 15], [45, 20]], 4.5, color);
      case "afro": return circles([[19, 19], [25, 15], [32, 14], [39, 15], [45, 19]], 5, color);
      case "glatze": return `<path d="M16 31c0-5 1-8 3-9v9zM48 31c0-5-1-8-3-9v9z" fill="${color}"/>`;
      case "baby": return `<path d="M32 13c-3-3-1-7 3-6c-3 1-3 4-1 5z" fill="${color}" stroke="${color}" stroke-width="1.5"/>`;
      default: return "";
    }
  }

  const HATS = {
    polizei: '<path d="M15 18c0-8 8-12 17-12s17 4 17 12z" fill="#2c3e66"/><rect x="14" y="16" width="36" height="5" rx="2" fill="#1d2a47"/><path d="M20 21h24l-3 3H23z" fill="#111"/><circle cx="32" cy="12" r="3" fill="#ffd23f"/>',
    feuerwehr: '<path d="M15 24c0-10 7-16 17-16s17 6 17 16z" fill="#d7262c"/><path d="M11 24h42c0 2-1 3-3 3H14c-2 0-3-1-3-3z" fill="#b01c22"/><path d="M32 8v16" stroke="#9e1a1f" stroke-width="3"/><rect x="28" y="14" width="8" height="7" rx="1.5" fill="#ffd23f"/>',
    koch: '<circle cx="24" cy="10" r="7" fill="#fff" stroke="#d5d9df"/><circle cx="32" cy="7" r="8" fill="#fff" stroke="#d5d9df"/><circle cx="40" cy="10" r="7" fill="#fff" stroke="#d5d9df"/><rect x="19" y="10" width="26" height="12" fill="#fff"/><rect x="19" y="18" width="26" height="5" fill="#eef1f5" stroke="#d5d9df"/>',
    bau: '<path d="M15 24c0-10 7-16 17-16s17 6 17 16z" fill="#ffc21a"/><path d="M12 24h40c0 2-1 3-3 3H15c-2 0-3-1-3-3z" fill="#e6a800"/><path d="M28 9h8v15h-8z" fill="#ffd75a"/>',
    stroh: '<ellipse cx="32" cy="20" rx="25" ry="5" fill="#e9c46a" stroke="#c9a04a"/><path d="M20 20c0-8 5-12 12-12s12 4 12 12z" fill="#f0d27c" stroke="#c9a04a"/><path d="M20 17h24v3H20z" fill="#e8463a"/>',
    haube: '<path d="M16 24c0-10 7-16 16-16s16 6 16 16z" fill="#2fa36b"/><rect x="15" y="21" width="34" height="6" rx="3" fill="#24875a"/><circle cx="32" cy="7" r="4" fill="#fff"/>',
    kappe: '<path d="M16.5 23c0-10 7-15 15.5-15s15.5 5 15.5 15z" fill="#2f6fd6"/><path d="M8 22.5h26v4.5h-21c-3 0-5-1.5-5-4.5z" fill="#2459b0"/><circle cx="32" cy="9" r="2" fill="#2459b0"/>',
    post: '<path d="M16.5 23c0-10 7-15 15.5-15s15.5 5 15.5 15z" fill="#ffc21a"/><path d="M30 22.5h26c0 3-2 4.5-5 4.5H32z" fill="#e6a800"/><circle cx="32" cy="15" r="3" fill="#1d2a47"/>',
    krone: '<path d="M19 19l-1-10 7 5 7-8 7 8 7-5-1 10z" fill="#ffd23f" stroke="#e0a800"/><circle cx="32" cy="12" r="1.8" fill="#e8463a"/>',
    schleife: '<path d="M38 12l6-5v10zM50 12l-6-5v10z" fill="#ff6fa8"/><circle cx="44" cy="12" r="2.5" fill="#e04d8a"/>',
    zauberhut: '<path d="M14 22h36c0 3-2 4-5 4H19c-3 0-5-1-5-4z" fill="#4b3a8f"/><path d="M19 22L33 1l12 21z" fill="#6a52c4"/><path d="M21 19h22" stroke="#ffd23f" stroke-width="2.5"/><path d="M33 8l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="#ffd23f"/>',
    weihnachtsmuetze: '<path d="M17 22c0-10 6-16 15-16c8 0 13 4 16 12l4 6-5 1c-1-3-2-5-3-6c1 2 1 3 1 4z" fill="#d7262c"/><circle cx="52" cy="24" r="3.5" fill="#fff"/><rect x="15" y="19" width="34" height="7" rx="3.5" fill="#fff"/>',
    blumenkranz: '<path d="M17 21c4-6 9-8 15-8s11 2 15 8" fill="none" stroke="#4f9d4f" stroke-width="2"/>' +
      [[18, 20, "#ff6fa8"], [23, 15.5, "#ffd23f"], [29, 13.5, "#8fd3ff"], [35, 13.5, "#ff6fa8"], [41, 15.5, "#ffd23f"], [46, 20, "#b98cf0"]]
        .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${c}"/><circle cx="${x}" cy="${y}" r="1.2" fill="#fff6c2"/>`).join(""),
    einhorn: '<path d="M17 22c3-7 9-10 15-10s12 3 15 10" fill="none" stroke="#ff6fa8" stroke-width="3" stroke-linecap="round"/><path d="M28 13L32 0l4 13z" fill="#ffe27a" stroke="#e0a800" stroke-linejoin="round"/><path d="M29.5 9l5-1.5M30.5 5l3-1" stroke="#e0a800" stroke-width="1"/><path d="M20 15l-3-6 7 3zM44 15l3-6-7 3z" fill="#fbd3e4" stroke="#ff6fa8"/>',
    diadem: '<path d="M19 20c4-4 8-6 13-6s9 2 13 6" fill="none" stroke="#c9d3dd" stroke-width="2.2"/><path d="M28 15l4-6 4 6z" fill="#dfe7ef" stroke="#a9b6c3"/><circle cx="32" cy="12.5" r="1.8" fill="#5bc0eb"/><circle cx="24" cy="16.5" r="1.3" fill="#ff6fa8"/><circle cx="40" cy="16.5" r="1.3" fill="#ff6fa8"/>',
    piratenhut: '<path d="M8 21c6 3 14 4 24 4s18-1 24-4c-2-8-12-15-24-15S10 13 8 21z" fill="#2a2a33"/><path d="M8 21c6 3 14 4 24 4s18-1 24-4" fill="none" stroke="#ffd23f" stroke-width="1.6"/><circle cx="32" cy="15" r="3.2" fill="#fff"/><path d="M29.5 19.5l5 0M30 18.5l4 2M34 18.5l-4 2" stroke="#fff" stroke-width="1"/>',
    katzenohren: '<path d="M17 21c3-7 9-10 15-10s12 3 15 10" fill="none" stroke="#3b2a20" stroke-width="2.5" stroke-linecap="round"/><path d="M18 18l1-11 8 6zM46 18l-1-11-8 6z" fill="#3b2a20"/><path d="M20 15.5l.6-5.5 4 3zM44 15.5l-.6-5.5-4 3z" fill="#ff9fc4"/>',
    kopfhoerer: '<path d="M16 27c0-12 7-18 16-18s16 6 16 18" fill="none" stroke="#3d4b63" stroke-width="3.5" stroke-linecap="round"/><rect x="11.5" y="22" width="8" height="13" rx="4" fill="#e8463a" stroke="#3d4b63" stroke-width="1.5"/><rect x="44.5" y="22" width="8" height="13" rx="4" fill="#e8463a" stroke="#3d4b63" stroke-width="1.5"/>'
  };
  // Hats that cover the top of the head: short hair disappears below them.
  const coveringHats = ["koch", "stroh", "haube", "kappe", "post", "zauberhut", "weihnachtsmuetze", "piratenhut"];
  // Helmets hide all hair except long hair falling down behind.
  const helmets = ["feuerwehr", "bau", "polizei"];

  const body = color => `<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="${color}"/>`;
  function shirt(style, c) {
    switch (style) {
      case "kragen": return body(c) + '<path d="M25 45l7 6 7-6" fill="#fff"/>';
      case "krawatte": return body(c) + '<path d="M25 45l7 6 7-6" fill="#fff"/><path d="M30 50h4l2 11-4 3-4-3z" fill="#e8463a"/>';
      case "kittel": return `<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="#fff" stroke="#d5d9df"/><path d="M26 45l6 12 6-12" fill="${c}"/><path d="M32 57v7" stroke="#d5d9df" stroke-width="1.5"/><path d="M22 47c-2 8 2 12 6 12" fill="none" stroke="#555" stroke-width="2"/><circle cx="28" cy="59" r="2.5" fill="#8a97a6"/>`;
      case "kochjacke": return `<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="#fff" stroke="#d5d9df"/><path d="M26 45h12l-2 4H28z" fill="${c}"/>` +
        circles([[28, 53], [28, 59], [36, 53], [36, 59]], 1.4, "#9aa5b1");
      case "warnweste": return body(c) + '<path d="M14 52h36M11 59h42" stroke="#d9e1e8" stroke-width="3"/><path d="M26 45l6 6 6-6" fill="#5b6470"/>';
      case "uniform": return body(c) + '<path d="M25 45l7 6 7-6" fill="#cfd8e3"/><path d="M42 53h7v5h-7z" fill="#ffd23f"/><circle cx="32" cy="56" r="1.3" fill="#ffd23f"/><circle cx="32" cy="61" r="1.3" fill="#ffd23f"/>';
      case "feuerwehr": return body(c) + '<path d="M12 56h40" stroke="#ffd23f" stroke-width="3.5"/><path d="M12 56h40" stroke="#d9e1e8" stroke-width="1.2"/>';
      case "kleid": return body(c) + '<path d="M26 45c3 4 9 4 12 0" fill="#fff" fill-opacity=".7"/>' +
        circles([[18, 55], [26, 60], [38, 58], [46, 54], [32, 52]], 1.6, "#fff").replaceAll('fill="#fff"', 'fill="#fff" fill-opacity=".7"');
      case "strampler": return `<path d="M12 64c0-11 9-18 20-18s20 7 20 18z" fill="${c}"/><circle cx="32" cy="55" r="3" fill="#fff" fill-opacity=".7"/>`;
      case "latzhose": return body("#e8463a") + `<path d="M20 50h24v14H20z" fill="${c}"/><path d="M20 50l-3-5M44 50l3-5" stroke="${c}" stroke-width="3"/><circle cx="22" cy="52" r="1.3" fill="#ffd23f"/><circle cx="42" cy="52" r="1.3" fill="#ffd23f"/>`;
      case "post": return body(c) + '<path d="M20 46l26 18" stroke="#7a4a26" stroke-width="3"/><rect x="40" y="54" width="14" height="10" rx="2" fill="#a0652f"/>';
      case "prinzessin": return body(c) + '<path d="M24 45c2 5 14 5 16 0l2 2c-2 7-18 7-20 0z" fill="#fff" fill-opacity=".8"/><path d="M14 52c3 2 5 2 8 0M42 52c3 2 5 2 8 0" stroke="#fff" stroke-opacity=".8" stroke-width="2" fill="none"/>' +
        circles([[32, 55], [27, 60], [37, 60]], 1.5, "#ffd23f");
      case "streifen": return body(c) + '<path d="M13 52h38M10 58h44" stroke="#fff" stroke-opacity=".75" stroke-width="3"/>';
      default: return body(c) + '<path d="M26 45c2 3 10 3 12 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>';
    }
  }

  // Toys sit in the lower right corner, held up at the shoulder.
  const TOYS = {
    teddy: circles([[47, 46], [57, 46]], 3, "#a0652f") + '<circle cx="52" cy="57" r="7" fill="#b9783c"/><circle cx="52" cy="49" r="5.5" fill="#b9783c"/><ellipse cx="52" cy="51" rx="2.4" ry="1.8" fill="#e8c39a"/>' +
      circles([[50, 48], [54, 48]], 0.9, INK) + '<circle cx="52" cy="50.5" r=".8" fill="' + INK + '"/>',
    ball: '<circle cx="52" cy="54" r="8" fill="#e8463a"/><path d="M44.5 51.5c5 2 10 2 15 0M44.5 56.5c5 2 10 2 15 0" stroke="#fff" stroke-width="2.2" fill="none"/><path d="M52 46v16" stroke="#ffd23f" stroke-width="2"/>',
    luftballon: '<path d="M50 64c0-9 4-14 4-27" stroke="#6b6b6b" stroke-width="1" fill="none"/><ellipse cx="54" cy="22" rx="7.5" ry="9" fill="#ff4f8b"/><path d="M52.5 31h3l-1.5 2.5z" fill="#ff4f8b"/><ellipse cx="51.5" cy="18.5" rx="2" ry="3" fill="#fff" fill-opacity=".6"/>',
    eis: '<path d="M47 50h10l-5 14z" fill="#e2a560"/><path d="M48.5 53l7 3M48 51.5l8 1" stroke="#c4863f" stroke-width=".9"/><circle cx="49.5" cy="47" r="4" fill="#ff9fc4"/><circle cx="54.5" cy="47" r="4" fill="#8fe0b0"/><circle cx="52" cy="43" r="4" fill="#fff2b3"/><circle cx="52" cy="39.5" r="1.5" fill="#e8463a"/>',
    zauberstab: '<path d="M46 63l9-18" stroke="#3b2a20" stroke-width="2.5" stroke-linecap="round"/><path d="M56 34l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#ffd23f" stroke="#e0a800"/>' +
      circles([[49, 36], [61, 50]], 1, "#ff6fa8"),
    lolli: '<path d="M52 64V48" stroke="#fff" stroke-width="2.5"/><circle cx="52" cy="42" r="7" fill="#ff6fa8"/><path d="M52 42m-4.5 0a4.5 4.5 0 1 1 9 0a3 3 0 1 1-6 0a1.5 1.5 0 1 1 3 0" fill="none" stroke="#fff" stroke-width="1.6"/>',
    auto: '<path d="M41 57l3-6h12l3 6z" fill="#8fd3ff" stroke="#2459b0"/><rect x="39" y="56" width="22" height="6" rx="2" fill="#2f6fd6"/>' + circles([[44, 62], [56, 62]], 2.6, INK),
    blume: '<path d="M52 64V49" stroke="#4f9d4f" stroke-width="2"/><path d="M52 58c-3-3-6-2-6 0c2 1 4 1 6 0z" fill="#4f9d4f"/>' +
      circles([[52, 40], [56.5, 43.5], [55, 48.5], [49, 48.5], [47.5, 43.5]], 3.4, "#ff6fa8") + '<circle cx="52" cy="45" r="2.6" fill="#ffd23f"/>',
    buch: '<path d="M42 50l10 3 10-3v13l-10 1-10-1z" fill="#e8463a"/><path d="M43.5 51.5l8.5 2.5v9l-8.5-1z" fill="#fff"/><path d="M60.5 51.5l-8.5 2.5v9l8.5-1z" fill="#f4f0e0"/><path d="M52 53v11" stroke="#b5302a" stroke-width="1"/>',
    einhorn: '<path d="M44 64c0-8 3-12 8-12s8 4 8 12z" fill="#fff" stroke="#e5d4f2"/><circle cx="52" cy="48" r="6" fill="#fff" stroke="#e5d4f2"/><path d="M50.5 42.5l2-7 2 7z" fill="#ffd23f"/>' +
      '<path d="M46 45c-2 2-2 6 0 8M47.5 44c-2 3-1.5 6 0 8" stroke="#ff6fa8" stroke-width="2" fill="none"/><circle cx="54" cy="48" r=".9" fill="' + INK + '"/><circle cx="56" cy="50.5" r="1.2" fill="#ff9fc4"/>',
    schwert: '<path d="M52 36l3 3-6 17-3-1z" fill="#d9c8a3" stroke="#a8916a"/><path d="M42 54l12 4" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/><path d="M46 58l-2 6" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/>',
    geschenk: '<rect x="43" y="49" width="18" height="15" rx="1.5" fill="#2fa36b"/><path d="M52 49v15M43 55h18" stroke="#e8463a" stroke-width="2.5"/><path d="M52 49c-3-5-8-4-6-1c1 1 4 1 6 1c2 0 5 0 6-1c2-3-3-4-6 1z" fill="#e8463a"/>',
    fussball: '<circle cx="52" cy="54" r="8" fill="#fff" stroke="' + INK + '" stroke-width="1.2"/><path d="M52 50.5l3.3 2.4-1.3 3.9h-4l-1.3-3.9z" fill="' + INK + '"/><path d="M52 50.5V46.3M55.3 52.9l4-1.3M54 56.8l2.4 3.4M50 56.8l-2.4 3.4M48.7 52.9l-4-1.3" stroke="' + INK + '" stroke-width="1.1"/>'
  };

  function eyes(color, baby, lashes) {
    const r = baby ? 2.4 : 2;
    let svg;
    if (color === INK) {
      svg = `<circle cx="26" cy="29" r="${r}" fill="${INK}"/><circle cx="38" cy="29" r="${r}" fill="${INK}"/>`;
    } else {
      svg = [26, 38].map(x => `<circle cx="${x}" cy="29" r="${r + 0.6}" fill="${color}"/><circle cx="${x}" cy="29" r="${r * 0.55}" fill="${INK}"/>`).join("");
    }
    if (baby || color !== INK) svg += `<circle cx="26.9" cy="28.1" r=".8" fill="#fff"/><circle cx="38.9" cy="28.1" r=".8" fill="#fff"/>`;
    if (lashes) svg += `<path d="M22.5 27.5l-1.6-1.4M23.5 26.2l-1-1.8M41.5 27.5l1.6-1.4M40.5 26.2l1-1.8" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>`;
    return svg;
  }

  function glasses(kind) {
    if (kind === "brille") {
      return `<circle cx="26" cy="29" r="4.6" fill="#fff" fill-opacity=".25" stroke="${INK}" stroke-width="1.6"/><circle cx="38" cy="29" r="4.6" fill="#fff" fill-opacity=".25" stroke="${INK}" stroke-width="1.6"/><path d="M30.6 29h2.8M21.4 28l-4.4-1.5M42.6 28l4.4-1.5" stroke="${INK}" stroke-width="1.6"/>`;
    }
    if (kind === "sonnenbrille") {
      return `<path d="M20 26h11v3.5c0 2.5-2 4-5 4s-6-1.5-6-4zM33 26h11v3.5c0 2.5-3 4-6 4s-5-1.5-5-4z" fill="#1f1a17"/><path d="M31 27h2M20 26.5l-3-1M44 26.5l3-1" stroke="#1f1a17" stroke-width="1.6"/><path d="M22 28l3-1.5M35 28l3-1.5" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>`;
    }
    if (kind === "herzbrille") {
      const heart = x => `<path d="M${x} 33.5c-4-3-6.5-5-6.5-7.5c0-2 1.5-3.3 3.3-3.3c1.4 0 2.6.8 3.2 2c.6-1.2 1.8-2 3.2-2c1.8 0 3.3 1.3 3.3 3.3c0 2.5-2.5 4.5-6.5 7.5z" fill="#ff4f8b" fill-opacity=".85" stroke="#d6336c" stroke-width="1"/>`;
      return heart(26) + heart(38) + `<path d="M29.5 27.5h5M19.5 26.5l-2.5-1M44.5 26.5l2.5-1" stroke="#d6336c" stroke-width="1.4"/>`;
    }
    return "";
  }

  // SVG markup for a face (an object like `defaults`).
  function svg(face) {
    const spec = { ...defaults, ...face };
    const has = key => spec.extras.includes(key);
    const [faceColor, shade] = lookup(skins, spec.skin)[2];
    const color = lookup(hairColors, spec.hairColor)[2];
    const shirtColor = lookup(shirtColors, spec.shirtColor)[2];
    const hat = spec.hat === "kein" ? null : spec.hat;
    const baby = spec.hair === "baby" || spec.shirt === "strampler";
    const headR = baby ? 16 : 15;
    const out = [];

    if (!helmets.includes(hat) || ["lang", "sehrlang", "zoepfe"].includes(spec.hair)) out.push(hairBack(spec.hair, color));
    out.push(shirt(spec.shirt, shirtColor));
    out.push(`<rect x="27" y="38" width="10" height="9" rx="3" fill="${shade}"/>`);
    out.push(`<circle cx="32" cy="27" r="${headR}" fill="${faceColor}"/>`);
    out.push(`<circle cx="${32 - headR}" cy="28" r="3.5" fill="${shade}"/><circle cx="${32 + headR}" cy="28" r="3.5" fill="${shade}"/>`);
    if (has("earrings")) out.push(`<circle cx="${32 - headR}" cy="32.5" r="1.6" fill="#ffd23f"/><circle cx="${32 + headR}" cy="32.5" r="1.6" fill="#ffd23f"/>`);
    if (!helmets.includes(hat) && !(coveringHats.includes(hat) && ["kurz", "stachel", "glatze_ganz", "baby"].includes(spec.hair))) {
      out.push(hairFront(spec.hair, color));
    }
    if (has("cheeks") || baby) out.push('<circle cx="22" cy="34" r="3" fill="#ff8f8f" fill-opacity=".45"/><circle cx="42" cy="34" r="3" fill="#ff8f8f" fill-opacity=".45"/>');
    if (has("freckles")) out.push(circles([[22, 32], [24.5, 33.5], [21.5, 34.5], [42, 32], [39.5, 33.5], [42.5, 34.5]], 0.9, "#b0663a"));
    if (has("wrinkles")) out.push(`<path d="M20 26c1-1 3-1 4 0M40 26c1-1 3-1 4 0M27 19h10" stroke="${shade}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`);
    if (spec.glasses !== "sonnenbrille" && spec.glasses !== "herzbrille") out.push(eyes(lookup(eyeColors, spec.eyes)[2], baby, has("lashes")));
    if (spec.beard === "vollbart") {
      out.push(`<path d="M17 28c0 11 6 17 15 17s15-6 15-17c-2 3-3 5-5 6c-2-2-6-3-10-3s-8 1-10 3c-2-1-3-3-5-6z" fill="${color}"/>`);
      out.push(`<ellipse cx="32" cy="37" rx="4" ry="2.2" fill="${faceColor}"/>`);
    }
    if (spec.beard === "vollbart" || spec.beard === "schnurrbart") {
      out.push(`<path d="M25 34.5c2-2.5 5-2.5 7-1c2-1.5 5-1.5 7 1c-2 1.5-5 1.5-7 0c-2 1.5-5 1.5-7 0z" fill="${color}"/>`);
    }
    const mouthY = spec.beard === "kein" ? 36 : 37;
    if (has("tongue")) out.push(`<path d="M30 ${mouthY + 1}h4v2.5a2 2 0 0 1-4 0z" fill="#ff7a8a"/>`);
    out.push(`<path d="M27 ${mouthY}c3 2.5 7 2.5 10 0" stroke="${has("lipstick") ? "#d6455a" : INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
    out.push(glasses(spec.glasses));
    if (hat) out.push(HATS[hat]);
    if (has("bow")) out.push(HATS.schleife);
    if (spec.toy !== "kein") out.push(TOYS[spec.toy] || "");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${out.join("")}</svg>`;
  }

  const cache = new Map();
  // A data: URL for an <img>, from a face or a token.
  function src(faceOrToken) {
    const face = typeof faceOrToken === "string" ? fromToken(faceOrToken) : faceOrToken;
    if (!face) return null;
    const key = toToken(face);
    if (!cache.has(key)) cache.set(key, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg(face))}`);
    return cache.get(key);
  }

  function random() {
    const pick = list => list[Math.floor(Math.random() * list.length)][0];
    const face = {};
    for (const [key, list] of parts) face[key] = pick(list);
    // Keep random faces mostly everyday: fewer hats, toys and beards.
    if (Math.random() < 0.5) face.hat = "kein";
    if (Math.random() < 0.5) face.toy = "kein";
    if (Math.random() < 0.7) face.beard = "kein";
    if (Math.random() < 0.6) face.glasses = "keine";
    face.extras = extras.filter(() => Math.random() < 0.2).map(([key]) => key);
    return face;
  }

  return {
    isToken, toToken, fromToken, svg, src, random, defaults,
    options: { skins, hairStyles, hairColors, eyeColors, beards, glassesList, shirts, shirtColors, hats, toys, extras }
  };
})();

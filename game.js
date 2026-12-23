(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const minimap = document.getElementById("minimap");
  const minimapCtx = minimap.getContext("2d");
  const speedDisplay = document.getElementById("speed");
  const missionTitle = document.getElementById("mission-title");
  const missionStep = document.getElementById("mission-step");
  const missionProgress = document.getElementById("mission-progress");
  const missionTotal = document.getElementById("mission-total");
  const dialog = document.getElementById("mission-dialog");
  const nameForm = document.getElementById("name-form");
  const nameInput = document.getElementById("player-name");
  const phone = document.getElementById("phone");
  const phoneRinging = document.getElementById("phone-ringing");
  const phoneMessage = document.getElementById("phone-message");
  const phoneCaller = document.getElementById("phone-caller");
  const phoneAvatar = document.getElementById("phone-avatar");
  const phoneTitle = document.getElementById("phone-title");
  const phoneGreeting = document.getElementById("phone-greeting");
  const phoneText = document.getElementById("phone-text");
  const phoneAccept = document.getElementById("phone-accept");
  const phoneDecline = document.getElementById("phone-decline");
  const phoneOther = document.getElementById("phone-other");
  const phoneClose = document.getElementById("phone-close");
  const phoneMessageFrom = document.getElementById("phone-message-from");
  const phoneMessageTitle = document.getElementById("phone-message-title");
  const phoneMessageText = document.getElementById("phone-message-text");
  const phoneMessageTime = document.getElementById("phone-message-time");
  const phonePicture = document.getElementById("phone-picture");
  const toast = document.getElementById("toast");
  const soundToggle = document.getElementById("sound-toggle");
  const soundMenu = document.getElementById("sound-menu");
  const sfxSlider = document.getElementById("sfx-volume");
  const musicSlider = document.getElementById("music-volume");
  const easyToggle = document.getElementById("easy-toggle");
  const sirenToggle = document.getElementById("siren-toggle");
  const gameFrame = document.querySelector(".game-frame");
  const bars = [...document.querySelectorAll(".speed-bars i")];
  const keys = { up: false, down: false, left: false, right: false };
  // What the driving code reads: the real keys, or nothing while the phone is busy.
  const noInput = { up: false, down: false, left: false, right: false };
  let input = keys;
  const start = { x: 985.5, y: 1077.9, angle: -1.87 };
  // The starting access road meets the cyclists' network at this junction.
  const cyclistNetworkStart = { x: 973, y: 1036.2 };
  const car = { ...start, velocity: 0 };
  const camera = { x: car.x, y: car.y };
  const world = { width: 2590, height: 1776 };
  // Junctions reachable from the start, for everyone who walks or cycles around.
  function makeWalkNetwork() {
    const nodes = new Map();
    const insideWorld = ([x, y]) => x >= 0 && x <= world.width && y >= 0 && y <= world.height;
    function nodeFor([x, y]) {
      const key = `${x},${y}`;
      if (!nodes.has(key)) nodes.set(key, { x, y, neighbors: [] });
      return nodes.get(key);
    }
    for (const road of MAP_DATA.roads) {
      if (road.type === "service" || road.type === "track") continue;
      for (let i = 1; i < road.p.length; i++) {
        const a = road.p[i - 1];
        const b = road.p[i];
        if (!insideWorld(a) || !insideWorld(b) || (a[0] === b[0] && a[1] === b[1])) continue;
        const from = nodeFor(a);
        const to = nodeFor(b);
        if (!from.neighbors.includes(to)) from.neighbors.push(to);
        if (!to.neighbors.includes(from)) to.neighbors.push(from);
      }
    }
    const origin = nodes.get(`${cyclistNetworkStart.x},${cyclistNetworkStart.y}`);
    if (!origin) throw new Error("Startpunkt ist nicht mit dem Straßennetz verbunden");
    const reachable = [origin];
    const visited = new Set(reachable);
    for (let i = 0; i < reachable.length; i++) {
      for (const neighbor of reachable[i].neighbors) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        reachable.push(neighbor);
      }
    }
    return reachable;
  }
  const walkNetwork = makeWalkNetwork();

  // Puts walkers (children on bikes, lost unicorns …) on random junctions far
  // from `near` and apart from each other, each heading down a random street.
  function placeWalkers(list, near) {
    // Reserve room for the random offset along each starting street.
    const candidates = walkNetwork.filter(node => Math.hypot(node.x - near.x, node.y - near.y) >= 660);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const selected = [];
    for (const candidate of candidates) {
      if (selected.every(other => Math.hypot(candidate.x - other.x, candidate.y - other.y) >= 220)) {
        selected.push(candidate);
        if (selected.length === list.length) break;
      }
    }
    if (selected.length !== list.length) throw new Error("Nicht genügend entfernte Startpunkte");
    return list.map((walker, i) => {
      const from = selected[i];
      const to = from.neighbors[Math.floor(Math.random() * from.neighbors.length)];
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      return { ...walker, from, to, distance: Math.random() * Math.min(10, length), collected: false };
    });
  }
  const cyclists = placeWalkers([
    { name: "Hanna", color: "#2ee44c", speed: 30 },
    { name: "Ronja", color: "#e21396", speed: 5 },
    { name: "Anton", color: "#5e4fe7", speed: 20 }
  ], start);
  const roadCells = new Map();
  const cellSize = 64;
  const carScale = 0.25;
  const zoomIn = document.getElementById("zoom-in");
  const zoomOut = document.getElementById("zoom-out");
  let width = 0;
  let height = 0;
  let scale = 1;
  let zoomLevel = 0;
  let lastTime = 0;
  let toastTimer;
  let roundStart = null;
  let playerName = "";
  let missions = [];
  let mission = null;
  // null (no mission running), "pickup" or "deliver"
  let missionPhase = null;
  // Phone: "idle", "ringing" (a mission is offered) or "message" (mission done).
  let phoneState = "idle";
  let offeredMission = null;
  // The last mission played or declined; the next call offers a different one.
  let lastMission = null;
  // Seconds until the phone rings; null while a mission runs or the phone is busy.
  let callTimer = null;
  let phoneTimer;
  const arrivalRadius = 25;
  let easyMode = false;
  // With the blue light on the car may go faster.
  let siren = false;
  const topSpeed = () => siren ? 90 : 55;
  // Caps the speed. If the car was already faster (blue light just switched
  // off) it slows down smoothly instead of stopping abruptly.
  const limitSpeed = (before, after, dt) => after <= topSpeed() ? after : Math.max(topSpeed(), Math.min(after, before - 60 * dt));
  try {
    easyMode = localStorage.getItem("easyMode") === "1";
  } catch (error) {
    console.warn("Einstellung für den leichten Modus konnte nicht gelesen werden.", error);
  }
  // Easy driving: the car runs along the centre line of the street graph.
  // `rail` holds the current edge (facing from -> to) and the distance from `from`.
  // `turnTaken` is set once a held steering key has been used for a turn, so holding
  // the key does not also take the next junction.
  const rail = { from: null, to: null, distance: 0, pendingTurn: null, lastJunction: null, lastSteering: 0, turnTaken: false, lastDown: false };
  const junctionLookahead = 60;
  const junctionGrace = 18;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = (width < 650 ? 1.65 : 2) * 1.25 ** zoomLevel;
  }

  function setZoom(level) {
    zoomLevel = Math.max(-1, Math.min(5, level));
    scale = (width < 650 ? 1.65 : 2) * 1.25 ** zoomLevel;
    zoomOut.disabled = zoomLevel === -1;
    zoomIn.disabled = zoomLevel === 5;
  }

  function path(points, close = false) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (close) ctx.closePath();
  }

  // Map colours. A mission with "theme": "winter" snows the map in while it runs.
  const themes = {
    summer: {
      ground: "#d6edac", areaStroke: "#9dc984", areaDefault: "#d4e5b3",
      areas: {
        water: "#9bdde3", wood: "#a6d68d", forest: "#a6d68d",
        farmland: "#f0eab6", meadow: "#c9eaa0", grass: "#c9eaa0",
        cemetery: "#b8dc98", park: "#bce59d", pitch: "#9bd795"
      },
      treeShadow: "#85b779", trees: ["#9bdc8d", "#75c584"], treeStroke: "#568f65", treeShine: "#dcf5bb", treeFace: "#397657",
      flowers: ["#ffd568", "#f58ba1"], waterway: "#79cbd7",
      roadEdge: "#9eb995", road: "#fff8e4", primary: "#ffedbb", primaryDash: "#ddcda9",
      rail: "#8c9884", railTies: "#f4efda", buildingShadow: "#9fbb92", roofStroke: "#a6776e", snow: false,
      miniRoadEdge: "#8fa886", miniPrimaryEdge: "#c79561", miniRoad: "#f9f6e5", miniPrimary: "#f8e5bb", snowfall: false,
      song: "polka"
    },
    winter: {
      ground: "#eef4f8", areaStroke: "#c9d9e3", areaDefault: "#e8f0f5",
      areas: {
        water: "#bfe2ee", wood: "#d6e6e6", forest: "#d6e6e6",
        farmland: "#f6f9fb", meadow: "#e6eff4", grass: "#e6eff4",
        cemetery: "#dfe9ee", park: "#e3eef1", pitch: "#dbe8ee"
      },
      treeShadow: "#c3d3dc", trees: ["#5f9a78", "#4f8c6c"], treeStroke: "#3e6f57", treeShine: "#ffffff", treeFace: "#2c5741",
      flowers: null, waterway: "#a7d4e4",
      roadEdge: "#aebfca", road: "#dfe6eb", primary: "#d7dfe6", primaryDash: "#bac6cf",
      rail: "#8d99a3", railTies: "#eef2f5", buildingShadow: "#c3d1da", roofStroke: "#8a96a0", snow: true,
      miniRoadEdge: "#a5b6c1", miniPrimaryEdge: "#a5b6c1", miniRoad: "#dfe6eb", miniPrimary: "#d7dfe6", snowfall: true,
      song: "tannenbaum"
    }
  };
  let theme = themes.summer;

  function setTheme(name) {
    const next = themes[name] || themes.summer;
    if (next !== theme) GameAudio.setSong(next.song);
    theme = next;
  }

  function drawArea(area) {
    path(area.p, true);
    ctx.fillStyle = theme.areas[area.type] || theme.areaDefault;
    ctx.fill();
    ctx.strokeStyle = theme.areaStroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawTree(x, y, size, variant) {
    ctx.fillStyle = theme.treeShadow;
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 3, size, size * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.trees[variant ? 1 : 0];
    ctx.strokeStyle = theme.treeStroke;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (theme.snow) {
      // A cap of snow on the treetop.
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x - size * 0.15, y - size * 0.2, size * 0.7, Math.PI * 0.95, Math.PI * 1.9);
      ctx.quadraticCurveTo(x, y - size * 0.05, x - size * 0.85, y - size * 0.15);
      ctx.fill();
    }
    ctx.strokeStyle = theme.treeShine;
    ctx.beginPath();
    ctx.arc(x - size * 0.2, y - size * 0.2, size * 0.45, Math.PI, Math.PI * 1.65);
    ctx.stroke();
    if (variant && size >= 6) {
      ctx.fillStyle = theme.treeFace;
      ctx.beginPath();
      ctx.arc(x - size * 0.22, y, 0.65, 0, Math.PI * 2);
      ctx.arc(x + size * 0.22, y, 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = theme.treeFace;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(x, y + size * 0.13, size * 0.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }

  function drawLandscape() {
    ctx.fillStyle = theme.ground;
    ctx.fillRect(-500, -500, world.width + 1000, world.height + 1000);
    MAP_DATA.areas.forEach(drawArea);
    // Deterministic decorative trees sit below the real street geometry.
    for (let i = 0; i < 430; i++) {
      const x = (i * 193.17 + (i % 7) * 31) % world.width;
      const y = (i * 337.31 + (i % 11) * 13) % world.height;
      drawTree(x, y, 4 + (i % 4), i % 2);
      if (i % 5 === 0 && theme.flowers) {
        ctx.fillStyle = theme.flowers[i % 2];
        ctx.beginPath();
        ctx.arc(x + 13, y + 9, 2, 0, Math.PI * 2);
        ctx.arc(x + 17, y + 7, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    MAP_DATA.waterways.forEach(points => {
      path(points);
      ctx.strokeStyle = theme.waterway;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    });
  }

  function roadWidth(type) {
    if (type === "primary" || type === "secondary") return 24;
    if (type === "tertiary" || type === "unclassified") return 19;
    if (type === "track" || type === "service") return 10;
    return 16;
  }

  function makeMinimapBackground(theme) {
    const background = document.createElement("canvas");
    background.width = minimap.width;
    background.height = minimap.height;
    const map = background.getContext("2d");
    map.fillStyle = theme.ground;
    map.fillRect(0, 0, background.width, background.height);
    map.setTransform(background.width / world.width, 0, 0, background.height / world.height, 0, 0);
    const trace = points => {
      map.beginPath();
      points.forEach(([x, y], i) => i ? map.lineTo(x, y) : map.moveTo(x, y));
    };
    for (const area of MAP_DATA.areas) {
      if (area.type !== "water") continue;
      trace(area.p);
      map.closePath();
      map.fillStyle = theme.areas.water;
      map.fill();
    }
    map.lineJoin = "round";
    map.lineCap = "round";
    for (const road of MAP_DATA.roads) {
      trace(road.p);
      map.strokeStyle = road.type === "primary" ? theme.miniPrimaryEdge : theme.miniRoadEdge;
      map.lineWidth = roadWidth(road.type) + 18;
      map.stroke();
    }
    for (const road of MAP_DATA.roads) {
      trace(road.p);
      map.strokeStyle = road.type === "primary" ? theme.miniPrimary : theme.miniRoad;
      map.lineWidth = roadWidth(road.type);
      map.stroke();
    }
    return background;
  }
  const minimapBackgrounds = new Map(Object.values(themes).map(item => [item, makeMinimapBackground(item)]));

  for (const road of MAP_DATA.roads) {
    const radius = roadWidth(road.type) / 2;
    for (let i = 1; i < road.p.length; i++) {
      const [x1, y1] = road.p[i - 1];
      const [x2, y2] = road.p[i];
      const segment = { x1, y1, x2, y2, radius };
      for (let x = Math.floor((Math.min(x1, x2) - radius) / cellSize); x <= Math.floor((Math.max(x1, x2) + radius) / cellSize); x++) {
        for (let y = Math.floor((Math.min(y1, y2) - radius) / cellSize); y <= Math.floor((Math.max(y1, y2) + radius) / cellSize); y++) {
          const key = `${x},${y}`;
          if (!roadCells.has(key)) roadCells.set(key, []);
          roadCells.get(key).push(segment);
        }
      }
    }
  }

  function pointOnRoad(x, y) {
    const segments = roadCells.get(`${Math.floor(x / cellSize)},${Math.floor(y / cellSize)}`) || [];
    return segments.some(segment => {
      const dx = segment.x2 - segment.x1;
      const dy = segment.y2 - segment.y1;
      const lengthSquared = dx * dx + dy * dy;
      const t = lengthSquared ? Math.max(0, Math.min(1, ((x - segment.x1) * dx + (y - segment.y1) * dy) / lengthSquared)) : 0;
      return Math.hypot(x - segment.x1 - t * dx, y - segment.y1 - t * dy) <= segment.radius;
    });
  }

  function carOnRoad(x, y, angle) {
    const forwardX = Math.cos(angle);
    const forwardY = Math.sin(angle);
    for (const forward of [-5, 0, 5]) {
      for (const side of [-3.25, 0, 3.25]) {
        if (!pointOnRoad(x + forward * forwardX - side * forwardY, y + forward * forwardY + side * forwardX)) return false;
      }
    }
    return true;
  }

  function turnCar(angle, dt) {
    if (carOnRoad(car.x, car.y, angle)) {
      car.angle = angle;
      return;
    }
    // A small nudge away from the curb gives the car room to turn.
    const nudge = Math.min(0.5, 10 * dt);
    for (let i = 0; i < 8; i++) {
      const direction = i * Math.PI / 4;
      const x = car.x + Math.cos(direction) * nudge;
      const y = car.y + Math.sin(direction) * nudge;
      if (x >= 0 && x <= world.width && y >= 0 && y <= world.height &&
          carOnRoad(x, y, car.angle) && carOnRoad(x, y, angle)) {
        car.x = x;
        car.y = y;
        car.angle = angle;
        return;
      }
    }
  }

  function moveCar(dx, dy, assistTime) {
    const fits = (x, y) => x >= 0 && x <= world.width && y >= 0 && y <= world.height && carOnRoad(x, y, car.angle);
    if (fits(car.x + dx, car.y + dy)) {
      car.x += dx;
      car.y += dy;
      return true;
    }
    // Slide along a nearby street rather than stopping on its edge.
    const segments = roadCells.get(`${Math.floor(car.x / cellSize)},${Math.floor(car.y / cellSize)}`) || [];
    let best = null;
    let bestProgress = 0;
    for (const segment of segments) {
      const length = Math.hypot(segment.x2 - segment.x1, segment.y2 - segment.y1);
      if (!length) continue;
      const tx = (segment.x2 - segment.x1) / length;
      const ty = (segment.y2 - segment.y1) / length;
      const along = dx * tx + dy * ty;
      const progress = along * along;
      if (progress > bestProgress && fits(car.x + tx * along, car.y + ty * along)) {
        best = { x: car.x + tx * along, y: car.y + ty * along, tx, ty };
        bestProgress = progress;
      }
    }
    if (!best || bestProgress < (dx * dx + dy * dy) * 0.25) return false;
    car.x = best.x;
    car.y = best.y;
    if (assistTime) {
      let roadAngle = Math.atan2(best.ty, best.tx);
      if (Math.cos(roadAngle - car.angle) < 0) roadAngle += Math.PI;
      const difference = Math.atan2(Math.sin(roadAngle - car.angle), Math.cos(roadAngle - car.angle));
      turnCar(car.angle + Math.max(-2 * assistTime, Math.min(2 * assistTime, difference)), assistTime);
    }
    return true;
  }

  function makeDrivingGraph() {
    const nodes = new Map();
    const insideWorld = ([x, y]) => x >= 0 && x <= world.width && y >= 0 && y <= world.height;
    const nodeFor = ([x, y]) => {
      const key = `${x},${y}`;
      if (!nodes.has(key)) nodes.set(key, { x, y, neighbors: [] });
      return nodes.get(key);
    };
    for (const road of MAP_DATA.roads) {
      for (let i = 1; i < road.p.length; i++) {
        const a = road.p[i - 1];
        const b = road.p[i];
        if (!insideWorld(a) || !insideWorld(b) || (a[0] === b[0] && a[1] === b[1])) continue;
        const from = nodeFor(a);
        const to = nodeFor(b);
        if (!from.neighbors.includes(to)) from.neighbors.push(to);
        if (!to.neighbors.includes(from)) to.neighbors.push(from);
      }
    }
    return [...nodes.values()];
  }
  const drivingGraph = makeDrivingGraph();

  const angleBetween = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const normalizeAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
  const edgeLength = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

  // Put the car on the nearest street centre line, facing roughly its current direction.
  function snapToRail() {
    let best = null;
    let bestDistance = Infinity;
    for (const a of drivingGraph) {
      for (const b of a.neighbors) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const lengthSquared = dx * dx + dy * dy;
        const t = Math.max(0, Math.min(1, ((car.x - a.x) * dx + (car.y - a.y) * dy) / lengthSquared));
        const distance = Math.hypot(car.x - a.x - t * dx, car.y - a.y - t * dy);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { a, b, t };
        }
      }
    }
    if (!best) return;
    const forward = Math.cos(angleBetween(best.a, best.b) - car.angle) >= 0;
    rail.from = forward ? best.a : best.b;
    rail.to = forward ? best.b : best.a;
    rail.distance = edgeLength(best.a, best.b) * (forward ? best.t : 1 - best.t);
    rail.pendingTurn = null;
    rail.lastJunction = null;
    placeOnRail();
  }

  function placeOnRail() {
    const fraction = rail.distance / edgeLength(rail.from, rail.to);
    car.x = rail.from.x + (rail.to.x - rail.from.x) * fraction;
    car.y = rail.from.y + (rail.to.y - rail.from.y) * fraction;
  }

  // Next edge after arriving at `node` from `previous`. With a turn direction
  // (-1 left, 1 right) the branch closest to a right angle on that side wins,
  // otherwise the straightest continuation.
  function chooseNext(previous, node, turn) {
    const options = node.neighbors.filter(neighbor => neighbor !== previous);
    if (!options.length) return null;
    const heading = angleBetween(previous, node);
    const deltas = options.map(option => ({ option, delta: normalizeAngle(angleBetween(node, option) - heading) }));
    if (turn && options.length > 1) {
      const turning = deltas.filter(({ delta }) => delta * turn > 0.35);
      if (turning.length) {
        return turning.reduce((best, item) =>
          Math.abs(item.delta - turn * Math.PI / 2) < Math.abs(best.delta - turn * Math.PI / 2) ? item : best
        ).option;
      }
    }
    return deltas.reduce((best, item) => Math.abs(item.delta) < Math.abs(best.delta) ? item : best).option;
  }

  // First junction ahead along the straightest path, within `limit` units.
  function junctionAhead(limit) {
    let previous = rail.from;
    let node = rail.to;
    let travelled = edgeLength(rail.from, rail.to) - rail.distance;
    while (travelled <= limit) {
      if (node.neighbors.length > 2) return node;
      const next = chooseNext(previous, node, 0);
      if (!next) return null;
      travelled += edgeLength(node, next);
      previous = node;
      node = next;
    }
    return null;
  }

  function railForward(amount) {
    while (amount > 0) {
      const length = edgeLength(rail.from, rail.to);
      const remaining = length - rail.distance;
      if (amount < remaining) {
        rail.distance += amount;
        return true;
      }
      amount -= remaining;
      const node = rail.to;
      const turn = rail.pendingTurn && rail.pendingTurn.node === node ? rail.pendingTurn.direction : 0;
      const next = chooseNext(rail.from, node, turn);
      // At a T-junction without steering input the car waits for a decision.
      if (!turn && node.neighbors.length > 2 && next &&
          Math.abs(normalizeAngle(angleBetween(node, next) - angleBetween(rail.from, node))) > 0.6) {
        rail.distance = length;
        return false;
      }
      if (turn) rail.turnTaken = true;
      if (node.neighbors.length > 2) {
        rail.pendingTurn = null;
        rail.lastJunction = { node, previous: rail.from };
      }
      if (!next) {
        rail.distance = length;
        return false;
      }
      rail.from = node;
      rail.to = next;
      rail.distance = 0;
    }
    return true;
  }

  function reverseRail() {
    const length = edgeLength(rail.from, rail.to);
    [rail.from, rail.to] = [rail.to, rail.from];
    rail.distance = length - rail.distance;
  }

  function moveOnRail(amount) {
    if (amount >= 0) return railForward(amount);
    // Reversing: travel the edge backwards, then face the original way again.
    const pending = rail.pendingTurn;
    rail.pendingTurn = null;
    reverseRail();
    const moved = railForward(-amount);
    reverseRail();
    rail.pendingTurn = pending;
    rail.lastJunction = null;
    return moved;
  }

  function steerOnRail(steering) {
    const pressed = steering && steering !== rail.lastSteering;
    rail.lastSteering = steering;
    if (!steering) {
      rail.turnTaken = false;
      return;
    }
    if (pressed) rail.turnTaken = false;
    if (rail.turnTaken) return;
    const ahead = car.velocity >= -0.2 ? junctionAhead(junctionLookahead) : null;
    if (ahead) {
      rail.pendingTurn = { node: ahead, direction: steering };
      return;
    }
    if (!pressed) return;
    // Steering just after a junction still takes the turn there.
    const last = rail.lastJunction;
    if (last && rail.from === last.node && rail.distance < junctionGrace) {
      const next = chooseNext(last.previous, last.node, steering);
      if (next && next !== rail.to) {
        rail.to = next;
        rail.distance = Math.min(rail.distance, edgeLength(rail.from, next));
        rail.lastJunction = null;
        rail.turnTaken = true;
        return;
      }
    }
    // Standing still away from junctions: turn around.
    if (Math.abs(car.velocity) < 2) {
      reverseRail();
      rail.pendingTurn = null;
      rail.lastJunction = null;
      rail.turnTaken = true;
    }
  }

  // ↓ turns the car around on the spot (U-turn) instead of reversing.
  function uTurn() {
    reverseRail();
    car.velocity = Math.min(Math.max(car.velocity, 0), 20);
    rail.pendingTurn = null;
    rail.lastJunction = null;
  }

  function updateEasyDriving(dt) {
    if (!rail.from) snapToRail();
    const steering = Number(input.right) - Number(input.left);
    const before = car.velocity;
    if (input.down && !rail.lastDown) uTurn();
    rail.lastDown = input.down;
    if (input.up) car.velocity += 85 * dt;
    else car.velocity *= Math.exp(-1.5 * dt);
    car.velocity = Math.max(0, limitSpeed(before, car.velocity, dt));
    if (car.velocity < 0.2 && !input.up) car.velocity = 0;
    steerOnRail(steering);
    if (!moveOnRail(car.velocity * dt)) car.velocity = 0;
    placeOnRail();
    const target = angleBetween(rail.from, rail.to);
    car.angle += normalizeAngle(target - car.angle) * (1 - Math.exp(-12 * dt));
  }

  function drawRoads() {
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const road of MAP_DATA.roads) {
      path(road.p);
      ctx.strokeStyle = theme.roadEdge;
      ctx.lineWidth = roadWidth(road.type) + 3;
      ctx.stroke();
    }
    for (const road of MAP_DATA.roads) {
      path(road.p);
      ctx.strokeStyle = road.type === "primary" ? theme.primary : theme.road;
      ctx.lineWidth = roadWidth(road.type);
      ctx.stroke();
    }
    for (const road of MAP_DATA.roads) {
      if (road.type !== "primary") continue;
      path(road.p);
      ctx.strokeStyle = theme.primaryDash;
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 9]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const rail of MAP_DATA.rails) {
      path(rail);
      ctx.strokeStyle = theme.rail;
      ctx.lineWidth = 5;
      ctx.stroke();
      path(rail);
      ctx.strokeStyle = theme.railTies;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawBuildings() {
    const roofs = ["#f39983", "#f6bb85", "#f5d385", "#e99191", "#d8a5c9", "#a9cddd"];
    MAP_DATA.buildings.forEach((points, index) => {
      ctx.save();
      ctx.translate(2, 3);
      path(points, true);
      ctx.fillStyle = theme.buildingShadow;
      ctx.fill();
      ctx.restore();
      path(points, true);
      ctx.fillStyle = roofs[index % roofs.length];
      ctx.strokeStyle = theme.roofStroke;
      ctx.lineWidth = 1;
      ctx.fill();
      if (theme.snow) {
        // Snow on the roof; a hint of its colour shows through.
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.fill();
      }
      ctx.stroke();
    });
  }

  function label(text, x, y, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.textAlign = "center";
    ctx.font = "700 10px 'DM Sans', sans-serif";
    ctx.letterSpacing = "1px";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#f7f3df";
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = "#9a9d83";
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  // Blue light bar on the roof; the two lamps flash in turn.
  function drawLightBar() {
    const left = Math.floor(performance.now() / 180) % 2 === 0;
    ctx.fillStyle = "#304e61";
    ctx.beginPath();
    ctx.roundRect(-8, -1.5, 16, 4.5, 2);
    ctx.fill();
    for (const [x, lit] of [[-4, left], [4, !left]]) {
      ctx.fillStyle = lit ? "#2f7cff" : "#9dbcf0";
      ctx.beginPath();
      ctx.roundRect(x - 3.2, -0.8, 6.4, 3.1, 1.5);
      ctx.fill();
    }
  }

  // Blue glow on the street around the car.
  function drawSirenGlow() {
    const left = Math.floor(performance.now() / 180) % 2 === 0;
    const side = left ? -1 : 1;
    const x = car.x + Math.cos(car.angle + Math.PI / 2) * side * 2;
    const y = car.y + Math.sin(car.angle + Math.PI / 2) * side * 2;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 26);
    glow.addColorStop(0, "rgba(47, 124, 255, 0.45)");
    glow.addColorStop(1, "rgba(47, 124, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCar() {
    if (siren) drawSirenGlow();
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle + Math.PI / 2);
    ctx.scale(carScale, carScale);
    ctx.fillStyle = "#4a5a424d";
    ctx.beginPath();
    ctx.ellipse(3, 5, 13, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#33483c";
    ctx.fillRect(-13, -12, 4, 8);
    ctx.fillRect(9, -12, 4, 8);
    ctx.fillRect(-13, 7, 4, 8);
    ctx.fillRect(9, 7, 4, 8);
    ctx.fillStyle = "#f36f60";
    ctx.strokeStyle = "#304e61";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-11, -19, 22, 38, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f9d27c";
    ctx.fillRect(-8, -17, 4, 3);
    ctx.fillRect(4, -17, 4, 3);
    ctx.fillStyle = "#b9dcd2";
    ctx.beginPath();
    ctx.roundRect(-8, -8, 16, 8, 2);
    ctx.fill();
    ctx.fillStyle = "#304e61";
    ctx.beginPath();
    ctx.arc(-3.5, -4.5, 1, 0, Math.PI * 2);
    ctx.arc(3.5, -4.5, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f3a087";
    ctx.beginPath();
    ctx.roundRect(-8, 2, 16, 9, 2);
    ctx.fill();
    ctx.fillStyle = "#b9dcd2";
    ctx.fillRect(-7, 12, 14, 3);
    if (siren) drawLightBar();
    if (easyMode && rail.pendingTurn && Math.floor(performance.now() / 300) % 2 === 0) {
      // Blinker shows the turn the car will take at the next junction.
      const side = rail.pendingTurn.direction;
      ctx.fillStyle = "#ffb52e";
      ctx.strokeStyle = "#304e61";
      ctx.lineWidth = 1.5;
      for (const y of [-16, 15]) {
        ctx.beginPath();
        ctx.arc(side * 12, y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function cyclistPosition(cyclist) {
    const dx = cyclist.to.x - cyclist.from.x;
    const dy = cyclist.to.y - cyclist.from.y;
    const fraction = cyclist.distance / Math.hypot(dx, dy);
    return {
      x: cyclist.from.x + dx * fraction,
      y: cyclist.from.y + dy * fraction,
      angle: Math.atan2(dy, dx)
    };
  }

  function advanceCyclist(cyclist, dt) {
    let remaining = cyclist.speed * dt;
    while (remaining > 0) {
      const length = Math.hypot(cyclist.to.x - cyclist.from.x, cyclist.to.y - cyclist.from.y);
      const untilJunction = length - cyclist.distance;
      if (remaining < untilJunction) {
        cyclist.distance += remaining;
        break;
      }
      remaining -= untilJunction;
      const previous = cyclist.from;
      cyclist.from = cyclist.to;
      const options = cyclist.from.neighbors.filter(node => node !== previous);
      cyclist.to = options.length ? options[Math.floor(Math.random() * options.length)] : previous;
      cyclist.distance = 0;
    }
  }

  function drawCyclist(cyclist) {
    const position = cyclistPosition(cyclist);
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.save();
    ctx.rotate(position.angle + Math.PI / 2);
    ctx.lineCap = "round";
    ctx.fillStyle = "#344b3b";
    ctx.beginPath();
    ctx.ellipse(0, -3.4, 0.9, 1.7, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 3.4, 0.9, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#344b3b";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -3.4);
    ctx.lineTo(0, 3.4);
    ctx.moveTo(-2, -2.2);
    ctx.lineTo(2, -2.2);
    ctx.stroke();
    ctx.fillStyle = cyclist.color;
    ctx.beginPath();
    ctx.ellipse(0, 0.9, 2.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f6d4ac";
    ctx.beginPath();
    ctx.arc(0, -1.6, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = `700 ${11 / scale}px 'DM Sans', sans-serif`;
    ctx.lineWidth = 3 / scale;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#fcf9eb";
    ctx.strokeText(cyclist.name, 0, -6);
    ctx.fillStyle = "#344b3b";
    ctx.fillText(cyclist.name, 0, -6);
    ctx.restore();
  }

  // Mission walkers (e.g. lost unicorns) that still have to be collected.
  const strays = () => mission?.collect?.filter(walker => !walker.collected) ?? [];

  function nearestStray() {
    let best = null;
    let bestDistance = Infinity;
    for (const walker of strays()) {
      const position = cyclistPosition(walker);
      const distance = Math.hypot(position.x - car.x, position.y - car.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = position;
      }
    }
    return best;
  }

  function drawStray(walker) {
    const position = cyclistPosition(walker);
    // A little hop while walking.
    const hop = Math.abs(Math.sin(performance.now() / 180 + walker.phase)) * 2;
    ctx.save();
    ctx.translate(position.x, position.y - hop);
    const size = 16;
    const image = Pictures.image(walker.emoji);
    if (image?.complete && image.naturalWidth) ctx.drawImage(image, -size / 2, -size, size, size);
    else {
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.font = `${size}px sans-serif`;
      // Emojis look the other way than they walk otherwise.
      if (Math.cos(position.angle) > 0) ctx.scale(-1, 1);
      ctx.fillText(walker.emoji, 0, 2);
      if (Math.cos(position.angle) > 0) ctx.scale(-1, 1);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = `800 ${10 / scale}px 'Nunito', 'DM Sans', sans-serif`;
    ctx.lineWidth = 3 / scale;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#fcf9eb";
    ctx.strokeText(walker.name, 0, -size - 1);
    ctx.fillStyle = walker.color;
    ctx.fillText(walker.name, 0, -size - 1);
    ctx.restore();
  }

  function missionTarget() {
    if (missionPhase === "pickup") return mission.collect ? nearestStray() : mission.pickup;
    if (missionPhase === "deliver") return mission.end;
    return null;
  }

  function drawMissionMarker() {
    const target = missionTarget();
    if (!target) return;
    const pulse = (performance.now() / 1200) % 1;
    const color = missionPhase === "pickup" ? "#e4775d" : "#4f9d6b";
    ctx.save();
    ctx.translate(target.x, target.y);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 1 - pulse;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, arrivalRadius * (0.4 + pulse * 0.6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.strokeStyle = "#fcf9eb";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Walkers to collect carry their own name label.
    const text = missionPhase === "pickup" ? (mission.collect ? "" : "ABHOLEN") : "ZIEL";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = `900 ${12 / scale}px 'Nunito', 'DM Sans', sans-serif`;
    ctx.lineWidth = 3 / scale;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#fcf9eb";
    ctx.strokeText(text, 0, -8);
    ctx.fillStyle = "#294c62";
    ctx.fillText(text, 0, -8);
    ctx.restore();
  }

  function drawWaypoint() {
    const nearest = missionTarget();
    if (!nearest) return;
    const distance = Math.hypot(nearest.x - car.x, nearest.y - car.y);
    if (distance < 70) return;
    const angle = Math.atan2(nearest.y - car.y, nearest.x - car.x);
    ctx.save();
    ctx.translate(car.x + Math.cos(angle) * 48, car.y + Math.sin(angle) * 48);
    ctx.rotate(angle);
    ctx.fillStyle = "#fcf9eb";
    ctx.strokeStyle = "#344d3e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e4775d";
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMinimap() {
    const sx = minimap.width / world.width;
    const sy = minimap.height / world.height;
    minimapCtx.drawImage(minimapBackgrounds.get(theme), 0, 0);
    minimapCtx.strokeStyle = "#466b54";
    minimapCtx.lineWidth = 2;
    minimapCtx.strokeRect(
      (camera.x - width / (2 * scale)) * sx,
      (camera.y - height / (2 * scale)) * sy,
      width / scale * sx,
      height / scale * sy
    );
    for (const cyclist of cyclists) {
      if (cyclist.collected) continue;
      const position = cyclistPosition(cyclist);
      minimapCtx.beginPath();
      minimapCtx.arc(position.x * sx, position.y * sy, 4, 0, Math.PI * 2);
      minimapCtx.fillStyle = cyclist.color;
      minimapCtx.strokeStyle = "#344d3e";
      minimapCtx.lineWidth = 1.5;
      minimapCtx.fill();
      minimapCtx.stroke();
    }
    for (const walker of strays()) {
      const position = cyclistPosition(walker);
      minimapCtx.beginPath();
      minimapCtx.arc(position.x * sx, position.y * sy, 3, 0, Math.PI * 2);
      minimapCtx.fillStyle = walker.color;
      minimapCtx.strokeStyle = "#344d3e";
      minimapCtx.lineWidth = 1;
      minimapCtx.fill();
      minimapCtx.stroke();
    }
    const target = missionTarget();
    if (target) {
      minimapCtx.save();
      minimapCtx.translate(target.x * sx, target.y * sy);
      minimapCtx.beginPath();
      for (let i = 0; i < 10; i++) {
        const radius = i % 2 ? 3.5 : 8;
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        minimapCtx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      minimapCtx.closePath();
      minimapCtx.fillStyle = missionPhase === "pickup" ? "#ffd45e" : "#6cbd8d";
      minimapCtx.strokeStyle = "#344d3e";
      minimapCtx.lineWidth = 1.5;
      minimapCtx.fill();
      minimapCtx.stroke();
      minimapCtx.restore();
    }
    minimapCtx.save();
    minimapCtx.translate(car.x * sx, car.y * sy);
    minimapCtx.rotate(car.angle);
    minimapCtx.beginPath();
    minimapCtx.moveTo(8, 0);
    minimapCtx.lineTo(-5, -5);
    minimapCtx.lineTo(-3, 0);
    minimapCtx.lineTo(-5, 5);
    minimapCtx.closePath();
    minimapCtx.fillStyle = "#e4775d";
    minimapCtx.strokeStyle = "#344d3e";
    minimapCtx.lineWidth = 2;
    minimapCtx.fill();
    minimapCtx.stroke();
    minimapCtx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-camera.x, -camera.y);
    drawLandscape();
    drawRoads();
    drawBuildings();
    label("WIENER STRASSE", 1540, 588, 0.02);
    label("KIRCHENGASSE", 854, 901, 1.34);
    label("DONAULÄNDE", 1120, 529, -0.02);
    label("BAHNWEG", 1075, 1196, -0.08);
    drawMissionMarker();
    cyclists.filter(cyclist => !cyclist.collected).forEach(drawCyclist);
    strays().forEach(drawStray);
    drawCar();
    drawWaypoint();
    ctx.restore();
    if (theme.snowfall) drawSnowfall();
    drawMinimap();
  }

  // Flakes drift down the screen and move with the map as the car drives.
  const snowflakes = Array.from({ length: 160 }, () => ({
    x: Math.random(), y: Math.random(), size: 1 + Math.random() * 2.5,
    speed: 25 + Math.random() * 35, sway: Math.random() * Math.PI * 2
  }));
  function drawSnowfall() {
    const time = performance.now() / 1000;
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    for (const flake of snowflakes) {
      // Positions wrap around the screen; parallax ties them to the camera.
      const depth = flake.size / 3.5;
      const x = ((flake.x * width + Math.sin(time * 0.8 + flake.sway) * 12 - camera.x * scale * depth) % width + width) % width;
      const y = ((flake.y * height + time * flake.speed - camera.y * scale * depth) % height + height) % height;
      ctx.moveTo(x + flake.size, y);
      ctx.arc(x, y, flake.size, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  function notify(message, duration = 2800) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), duration);
  }

  function resetCar() {
    Object.assign(car, start, { velocity: 0 });
    Object.assign(camera, { x: start.x, y: start.y });
    rail.from = null;
  }

  // ----- Missions -----

  const fillName = text => text.replaceAll("{name}", playerName);

  // Nearest point on a street centre line.
  function roadPoint([x, y]) {
    let best = null;
    let bestDistance = Infinity;
    for (const a of drivingGraph) {
      for (const b of a.neighbors) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
        const distance = Math.hypot(x - a.x - t * dx, y - a.y - t * dy);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { x: a.x + t * dx, y: a.y + t * dy };
        }
      }
    }
    return best;
  }

  function validMission(data) {
    const point = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite) &&
      value[0] >= 0 && value[0] <= world.width && value[1] >= 0 && value[1] <= world.height;
    const optionalText = value => value === undefined || typeof value === "string";
    const collect = data?.collect;
    const validCollect = collect === undefined || (Array.isArray(collect) && collect.length >= 1 && collect.length <= 5 &&
      collect.every(item => item && typeof item.name === "string" && typeof item.emoji === "string" &&
        optionalText(item.color) && (item.speed === undefined || (Number.isFinite(item.speed) && item.speed >= 0))));
    return data && typeof data.title === "string" && typeof data.description === "string" && validCollect &&
      (data.theme === undefined || Object.hasOwn(themes, data.theme)) &&
      (collect !== undefined || point(Entities.point(data.mission_location))) && point(Entities.point(data.mission_end)) &&
      (data.person === undefined || Entities.person(data.person) !== null) &&
      optionalText(data.caller) && optionalText(data.greeting) && optionalText(data.pickup_message) && optionalText(data.success_message);
  }

  // Missions made in the editor without the local server live in this browser.
  function loadBrowserMissions() {
    try {
      const list = JSON.parse(localStorage.getItem("customMissions") || "[]");
      if (!Array.isArray(list)) return [];
      return list.filter(item => item && validMission(item.mission)).map(item => ({ ...item.mission, file: item.id }));
    } catch (error) {
      console.warn("Eigene Missionen aus dem Browser konnten nicht gelesen werden.", error);
      return [];
    }
  }

  async function loadMissions() {
    let fromFiles = [];
    try {
      fromFiles = await loadFileMissions();
    } catch (error) {
      console.error("Missionen konnten nicht geladen werden.", error);
    }
    return [...fromFiles, ...loadBrowserMissions()];
  }

  async function loadFileMissions() {
    const base = new URL("missions/", document.baseURI);
    const response = await fetch(new URL("index.json", base));
    if (!response.ok) throw new Error(`missions/index.json: HTTP ${response.status}`);
    const files = await response.json();
    const loaded = await Promise.all(files.map(async file => {
      try {
        const missionResponse = await fetch(new URL(file, base));
        if (!missionResponse.ok) throw new Error(`HTTP ${missionResponse.status}`);
        const data = await missionResponse.json();
        if (!validMission(data)) throw new Error("ungültiger Aufbau");
        return { ...data, file };
      } catch (error) {
        console.error(`Mission ${file} konnte nicht geladen werden:`, error);
        return null;
      }
    }));
    return loaded.filter(Boolean);
  }
  // index.html?mission=m_006.json (from the editor's "try it" button): this
  // mission calls first, after a short moment. index.html?mission=2412 loads
  // the secret mission missions/2412.json, which is not in index.json and so
  // never calls by chance.
  async function loadRequestedMission() {
    const key = new URLSearchParams(location.search).get("mission");
    if (!key) return null;
    const listed = missions.find(item => item.file === key);
    if (listed || !/^[A-Za-z0-9_-]+$/.test(key)) return listed || null;
    const file = `${key}.json`;
    try {
      const response = await fetch(new URL(`missions/${file}`, document.baseURI));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!validMission(data)) throw new Error("ungültiger Aufbau");
      return { ...data, file };
    } catch (error) {
      console.error(`Mission ${file} konnte nicht geladen werden:`, error);
      return null;
    }
  }
  let requestedMission = null;
  const missionsReady = Entities.load().then(loadMissions).then(async loaded => {
    missions = loaded;
    requestedMission = await loadRequestedMission();
  });

  function updateMissionCard() {
    if (!mission) {
      missionTitle.textContent = "Freie Fahrt";
      missionStep.textContent = missions.length ? "Fahr herum – gleich klingelt dein Handy." : "Fahr herum und sammle die Kinder ein.";
      missionProgress.textContent = "0";
      missionTotal.textContent = "2";
      return;
    }
    missionTitle.textContent = mission.data.title;
    if (mission.collect) {
      const found = mission.collect.filter(walker => walker.collected).length;
      missionStep.textContent = missionPhase === "pickup"
        ? `Folge dem Pfeil und sammle alle ein: ${found} / ${mission.collect.length}`
        : "Jetzt ab zum Ziel!";
      missionProgress.textContent = String(found);
      missionTotal.textContent = String(mission.collect.length + 1);
      return;
    }
    missionStep.textContent = missionPhase === "pickup" ? "Folge dem Pfeil zum Abholort." : "Jetzt ab zum Ziel!";
    missionProgress.textContent = missionPhase === "pickup" ? "0" : "1";
    missionTotal.textContent = "2";
  }

  // ----- Phone calls -----

  const randomCallDelay = () => 5 + Math.random() * 15;

  // A random mission other than the running one and those passed in `exclude`.
  function pickMission(...exclude) {
    const others = missions.filter(item => item !== mission?.data && !exclude.includes(item));
    const choices = others.length ? others : missions;
    return choices[Math.floor(Math.random() * choices.length)] || null;
  }

  function showPhone(state) {
    phoneState = state;
    phone.dataset.state = state;
    phone.hidden = state === "idle";
    phoneRinging.hidden = state !== "ringing";
    phoneMessage.hidden = state !== "message";
    clearTimeout(phoneTimer);
  }

  function ring() {
    offeredMission = requestedMission || pickMission(lastMission);
    requestedMission = null;
    if (!offeredMission) return;
    showPhone("ringing");
    showOffer();
    GameAudio.ring();
  }

  function showOffer() {
    const caller = Entities.callerName(offeredMission.caller ?? "Unbekannte Nummer");
    phoneCaller.textContent = caller;
    Pictures.fill(phonePicture, offeredMission.picture ?? "📞");
    Pictures.fill(phoneAvatar, Entities.callerEmoji(offeredMission.caller) ??
      ((offeredMission.caller ?? "?").trim().charAt(0).toUpperCase() || "?"));
    phoneTitle.textContent = offeredMission.title;
    phoneGreeting.textContent = fillName(offeredMission.greeting ?? "Hey {name}!");
    phoneText.textContent = fillName(offeredMission.description);
    phoneText.parentElement.scrollTop = 0;
    phoneOther.disabled = !missions.some(item => item !== offeredMission);
  }

  function hangUp() {
    GameAudio.stopRing();
    showPhone("idle");
    if (!mission) callTimer = randomCallDelay();
  }

  function acceptCall() {
    if (phoneState !== "ringing") return;
    const data = offeredMission;
    GameAudio.stopRing();
    GameAudio.pickupPhone();
    showPhone("idle");
    mission = {
      data,
      pickup: data.collect ? null : roadPoint(Entities.point(data.mission_location)),
      end: roadPoint(Entities.point(data.mission_end)),
      collect: data.collect ? placeWalkers(data.collect.map(item => ({
        name: item.name, emoji: item.emoji, color: item.color ?? "#c2409b", speed: item.speed ?? 8, phase: Math.random() * Math.PI
      })), car) : null
    };
    missionPhase = "pickup";
    setTheme(data.theme);
    roundStart = performance.now();
    callTimer = null;
    updateMissionCard();
    notify(`Los geht's! Folge dem Pfeil. ➜`);
  }

  function declineCall() {
    if (phoneState !== "ringing") return;
    lastMission = offeredMission;
    hangUp();
    notify("📵 Abgelehnt – gleich ruft jemand anderes an.");
  }

  function otherMission() {
    if (phoneState !== "ringing") return;
    offeredMission = pickMission(offeredMission);
    showOffer();
  }

  function completeMission() {
    const seconds = roundStart === null ? 0 : (performance.now() - roundStart) / 1000;
    const data = mission.data;
    lastMission = data;
    roundStart = null;
    mission = null;
    missionPhase = null;
    setTheme(null);
    updateMissionCard();
    GameAudio.success();
    phoneMessageFrom.textContent = Entities.callerName(data.caller ?? "Unbekannte Nummer");
    phoneMessageTitle.textContent = `Mission geschafft: ${data.title}`;
    phoneMessageText.textContent = fillName(data.success_message ?? "Danke, {name}! Mission erfüllt.");
    phoneMessageTime.textContent = `⏱ ${seconds.toFixed(1).replace(".", ",")} Sekunden`;
    Pictures.fill(document.getElementById("phone-message-picture"), data.picture ? `🏆 ${data.picture}` : "🏆");
    showPhone("message");
    phoneTimer = setTimeout(hangUp, 15000);
  }

  // Mission walkers stroll around until the car comes close.
  function collectStrays(dt) {
    for (const walker of strays()) {
      advanceCyclist(walker, dt);
      const position = cyclistPosition(walker);
      if (Math.hypot(car.x - position.x, car.y - position.y) >= arrivalRadius) continue;
      walker.collected = true;
      playPickupSound();
      const left = strays().length;
      if (left) {
        notify(`${walker.emoji} ${walker.name} ist eingestiegen! Noch ${left} – folge dem Pfeil.`, 3500);
      } else {
        missionPhase = "deliver";
        notify(fillName(mission.data.pickup_message ?? "Alle eingesammelt! Jetzt ab zum Ziel."), 4500);
      }
      updateMissionCard();
    }
  }

  function updateMission(dt) {
    if (!dialog.hidden) return;
    if (!mission && phoneState === "idle" && callTimer !== null) {
      callTimer -= dt;
      if (callTimer <= 0) {
        callTimer = null;
        ring();
      }
    }
    if (missionPhase === "pickup" && mission.collect) {
      collectStrays(dt);
      return;
    }
    const target = missionTarget();
    if (!target || Math.hypot(car.x - target.x, car.y - target.y) >= arrivalRadius) return;
    if (missionPhase === "pickup") {
      missionPhase = "deliver";
      updateMissionCard();
      playPickupSound();
      const message = fillName(mission.data.pickup_message ?? "Eingestiegen! Jetzt ab zum Ziel.");
      notify(message, 4500);
    } else {
      completeMission();
    }
  }

  phoneAccept.addEventListener("click", acceptCall);
  phoneDecline.addEventListener("click", declineCall);
  phoneOther.addEventListener("click", otherMission);
  phoneClose.addEventListener("click", hangUp);


  nameForm.addEventListener("submit", async event => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (!name) return;
    startAudio();
    playerName = name;
    document.getElementById("intro-name").textContent = name;
    try {
      localStorage.setItem("playerName", name);
    } catch (error) {
      console.warn("Name konnte nicht gespeichert werden.", error);
    }
    const button = nameForm.querySelector("button");
    button.disabled = true;
    await missionsReady;
    button.disabled = false;
    dialog.hidden = true;
    updateMissionCard();
    if (missions.length || requestedMission) {
      callTimer = requestedMission ? 3 : randomCallDelay();
      notify(`Hallo ${name}! Fahr los – gleich klingelt dein Handy. 📱`, 4500);
    } else {
      notify("Die Missionen konnten nicht geladen werden (Spiel über einen Webserver starten). Freie Fahrt!", 6000);
    }
  });

  // ----- Sound -----

  function loadVolume(key, fallback) {
    try {
      const value = Number(localStorage.getItem(key));
      return localStorage.getItem(key) !== null && value >= 0 && value <= 100 ? value : fallback;
    } catch (error) {
      console.warn("Lautstärke konnte nicht gelesen werden.", error);
      return fallback;
    }
  }

  function updateVolumes() {
    const sfx = Number(sfxSlider.value);
    const music = Number(musicSlider.value);
    GameAudio.setVolumes({ sfx: sfx / 100, music: music / 100 });
    for (const slider of [sfxSlider, musicSlider]) {
      document.querySelector(`output[for="${slider.id}"]`).textContent = `${slider.value} %`;
    }
    soundToggle.textContent = sfx || music ? "🔊" : "🔇";
    try {
      localStorage.setItem("sfxVolume", String(sfx));
      localStorage.setItem("musicVolume", String(music));
    } catch (error) {
      console.warn("Lautstärke konnte nicht gespeichert werden.", error);
    }
  }

  function setSoundMenu(open) {
    soundMenu.hidden = !open;
    soundToggle.setAttribute("aria-expanded", String(open));
    soundToggle.setAttribute("aria-label", open ? "Tonmenü schließen" : "Tonmenü öffnen");
    soundToggle.setAttribute("title", open ? "Tonmenü schließen" : "Lautstärke einstellen");
  }

  let audioWarningShown = false;
  function startAudio() {
    if (GameAudio.start() || audioWarningShown) return;
    audioWarningShown = true;
    notify("Audio wird von diesem Browser nicht unterstützt.");
  }

  const updateEngineSound = () => GameAudio.engine(Math.abs(car.velocity), dialog.hidden && input.up);
  const playPickupSound = () => GameAudio.pickup();

  function updateFreeDriving(dt) {
    const steering = Number(input.right) - Number(input.left);
    const before = car.velocity;
    if (input.up && (!steering || car.velocity < 30)) car.velocity += 85 * dt;
    if (input.down) car.velocity -= 100 * dt;
    if (!input.up && !input.down) car.velocity *= Math.exp(-1.5 * dt);
    car.velocity = Math.max(-25, limitSpeed(before, car.velocity, dt));
    if (Math.abs(car.velocity) < 0.2 && !input.up && !input.down) car.velocity = 0;
    if (steering && car.velocity > 30) car.velocity = Math.max(30, car.velocity - 20 * dt);
    const direction = car.velocity < -0.2 ? -1 : 1;
    const turnSpeed = Math.max(3.2, Math.min(7, Math.abs(car.velocity) * 0.22));
    if (steering) turnCar(car.angle + steering * direction * turnSpeed * dt, dt);
    const distance = car.velocity * dt;
    const steps = Math.ceil(Math.abs(distance));
    for (let i = 0; i < steps; i++) {
      if (!moveCar(Math.cos(car.angle) * distance / steps, Math.sin(car.angle) * distance / steps, steering ? 0 : dt / steps)) {
        car.velocity = 0;
        break;
      }
    }
  }

  function update(dt) {
    for (const cyclist of cyclists) {
      if (!cyclist.collected) advanceCyclist(cyclist, dt);
    }
    // Don't text and drive: while the phone rings or shows a message the car brakes.
    const phoneBusy = phoneState !== "idle";
    input = phoneBusy ? noInput : keys;
    if (!dialog.hidden) car.velocity = 0;
    else {
      if (phoneBusy) car.velocity *= Math.exp(-5 * dt);
      if (easyMode) updateEasyDriving(dt);
      else updateFreeDriving(dt);
    }
    const follow = 1 - Math.exp(-5 * dt);
    camera.x += (car.x - camera.x) * follow;
    camera.y += (car.y - camera.y) * follow;
    for (const cyclist of cyclists) {
      if (cyclist.collected) continue;
      const position = cyclistPosition(cyclist);
      if (Math.hypot(car.x - position.x, car.y - position.y) < arrivalRadius) {
        cyclist.collected = true;
        const found = cyclists.filter(item => item.collected).length;
        notify(found === cyclists.length
          ? `${cyclist.name} ist eingestiegen! Bonus: alle ${found} Kinder an Bord! ✳`
          : `${cyclist.name} ist eingestiegen! Bonus: ${found} / ${cyclists.length} ✳`);
        playPickupSound();
      }
    }
    updateMission(dt);
    const speed = Math.round(Math.abs(car.velocity));
    speedDisplay.textContent = speed;
    bars.forEach((bar, i) => bar.classList.toggle("active", speed > i * 14 + 2));
    updateEngineSound();
  }

  function frame(time) {
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function toggleSiren() {
    siren = !siren;
    startAudio();
    GameAudio.siren(siren);
    const text = siren ? "Blaulicht ausschalten (Leertaste)" : "Blaulicht einschalten (Leertaste)";
    sirenToggle.setAttribute("aria-pressed", String(siren));
    sirenToggle.setAttribute("aria-label", text);
    sirenToggle.setAttribute("title", text);
    gameFrame.classList.toggle("siren", siren);
    notify(siren ? "🚨 Blaulicht an – du darfst bis 90 km/h fahren!" : "Blaulicht aus – wieder höchstens 55 km/h.");
  }
  sirenToggle.addEventListener("click", toggleSiren);

  const keyMap = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
  window.addEventListener("keydown", event => {
    if (!dialog.hidden || event.target instanceof HTMLInputElement) return;
    if (event.key === "1" || event.key === "2") {
      event.preventDefault();
      if (!event.repeat) setZoom(zoomLevel + (event.key === "1" ? 1 : -1));
      return;
    }
    if (event.code === "Space") {
      // Also keeps a focused button from being "clicked" by the space bar.
      event.preventDefault();
      if (!event.repeat) toggleSiren();
      return;
    }
    const key = keyMap[event.key] || keyMap[event.key.toLowerCase()];
    if (key) {
      event.preventDefault();
      startAudio();
      keys[key] = true;
    }
  });
  window.addEventListener("keyup", event => {
    if (event.code === "Space" && !(event.target instanceof HTMLInputElement)) event.preventDefault();
    const key = keyMap[event.key] || keyMap[event.key.toLowerCase()];
    if (key) {
      event.preventDefault();
      keys[key] = false;
    }
  });
  window.addEventListener("blur", () => Object.keys(keys).forEach(key => { keys[key] = false; }));
  soundToggle.addEventListener("click", () => {
    startAudio();
    setSoundMenu(soundMenu.hidden);
  });
  sfxSlider.addEventListener("input", updateVolumes);
  musicSlider.addEventListener("input", updateVolumes);

  // A sample sound lets the player hear the effects volume.
  sfxSlider.addEventListener("change", () => {
    startAudio();
    playPickupSound();
  });
  document.addEventListener("pointerdown", event => {
    if (!soundMenu.hidden && !soundMenu.contains(event.target) && !soundToggle.contains(event.target)) setSoundMenu(false);
  });
  soundMenu.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      setSoundMenu(false);
      soundToggle.focus();
    }
  });
  function updateEasyToggle() {
    const text = easyMode ? "Leichtes Fahren ausschalten" : "Leichtes Fahren einschalten";
    easyToggle.setAttribute("aria-pressed", String(easyMode));
    easyToggle.setAttribute("aria-label", text);
    easyToggle.setAttribute("title", text);
  }
  easyToggle.addEventListener("click", () => {
    easyMode = !easyMode;
    try {
      localStorage.setItem("easyMode", easyMode ? "1" : "0");
    } catch (error) {
      console.warn("Einstellung für den leichten Modus konnte nicht gespeichert werden.", error);
    }
    updateEasyToggle();
    rail.from = null;
    notify(easyMode ? "Leichtes Fahren: Lenke vor einer Kreuzung, um abzubiegen!" : "Freies Fahren: Du lenkst selbst!");
  });
  zoomIn.addEventListener("click", () => setZoom(zoomLevel + 1));
  zoomOut.addEventListener("click", () => setZoom(zoomLevel - 1));
  canvas.addEventListener("contextmenu", event => {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = camera.x + (event.clientX - rect.left - width / 2) / scale;
    const y = camera.y + (event.clientY - rect.top - height / 2) / scale;
    const coordinates = `${x.toFixed(1)}, ${y.toFixed(1)}`;
    if (!navigator.clipboard?.writeText) {
      console.error("Clipboard API ist nicht verfügbar.");
      notify("Zwischenablage ist nicht verfügbar.");
      return;
    }
    navigator.clipboard.writeText(coordinates).then(
      () => notify(`Koordinaten kopiert: ${coordinates}`),
      error => {
        console.error("Koordinaten konnten nicht kopiert werden.", error);
        notify("Koordinaten konnten nicht kopiert werden.");
      }
    );
  });
  canvas.addEventListener("wheel", event => {
    if (event.ctrlKey || event.deltaY === 0) return;
    event.preventDefault();
    setZoom(zoomLevel + (event.deltaY < 0 ? 1 : -1));
  }, { passive: false });
  document.querySelectorAll(".menu-toggle").forEach(button => {
    const content = document.getElementById(button.getAttribute("aria-controls"));
    button.addEventListener("click", () => {
      const collapsed = !content.hidden;
      content.hidden = collapsed;
      button.parentElement.classList.toggle("is-collapsed", collapsed);
      button.setAttribute("aria-expanded", String(!collapsed));
      button.setAttribute("aria-label", `${button.dataset.menuName} ${collapsed ? "öffnen" : "schließen"}`);
      button.textContent = collapsed ? `${button.dataset.menuName} öffnen` : "×";
    });
  });
  document.querySelectorAll("[data-key]").forEach(button => {
    const release = () => {
      keys[button.dataset.key] = false;
      button.classList.remove("pressed");
    };
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      startAudio();
      keys[button.dataset.key] = true;
      button.classList.add("pressed");
    });
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });
  document.getElementById("reset").addEventListener("click", () => {
    resetCar();
    notify("Zurück am Startpunkt!");
  });
  window.addEventListener("resize", resize);
  updateEasyToggle();
  sfxSlider.value = loadVolume("sfxVolume", 80);
  musicSlider.value = loadVolume("musicVolume", 40);
  updateVolumes();
  try {
    nameInput.value = localStorage.getItem("playerName") || "";
  } catch (error) {
    console.warn("Gespeicherter Name konnte nicht gelesen werden.", error);
  }
  nameInput.focus();
  resize();
  requestAnimationFrame(frame);
})();

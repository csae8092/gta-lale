// People and places (data/persons.json, data/places.json), shared by the game
// and the mission editor. Missions refer to them by id:
//   caller            person id, or free text (e.g. "Polizei")
//   person            id of the person who is picked up (optional)
//   mission_location  place id, or a point [x, y]
//   mission_end       place id, or a point [x, y]
const Entities = (() => {
  "use strict";

  let persons = new Map();
  let places = new Map();

  async function fetchList(file) {
    const response = await fetch(new URL(`data/${file}`, document.baseURI));
    if (!response.ok) throw new Error(`data/${file}: HTTP ${response.status}`);
    const list = await response.json();
    if (!Array.isArray(list)) throw new Error(`data/${file}: keine Liste`);
    return new Map(list.filter(item => item && typeof item.id === "string").map(item => [item.id, item]));
  }

  let loading = null;
  function load() {
    loading ??= Promise.all([
      fetchList("persons.json").then(map => { persons = map; }),
      fetchList("places.json").then(map => { places = map; })
    ]).catch(error => console.warn("Personen und Orte konnten nicht geladen werden.", error));
    return loading;
  }

  const person = id => (typeof id === "string" && persons.get(id)) || null;
  const place = id => (typeof id === "string" && places.get(id)) || null;

  // A point [x, y] for a place id or a literal point; null if unknown.
  function point(ref) {
    if (Array.isArray(ref)) return ref;
    return place(ref)?.location ?? null;
  }

  // The name children see: the nickname ("Mama") or first name.
  const personName = item => item.nickname || item.first_name;

  function callerName(caller) {
    const item = person(caller);
    return item ? personName(item) : caller;
  }

  const callerEmoji = caller => person(caller)?.emoji ?? null;

  // Copies of the lists, for the editor.
  const all = () => ({
    persons: [...persons.values()].map(item => ({ ...item })),
    places: [...places.values()].map(item => ({ ...item, home_of: [...(item.home_of || [])] }))
  });

  // After the editor saved new lists.
  function set(personList, placeList) {
    persons = new Map(personList.map(item => [item.id, item]));
    places = new Map(placeList.map(item => [item.id, item]));
  }

  return { load, person, place, point, personName, callerName, callerEmoji, all, set };
})();

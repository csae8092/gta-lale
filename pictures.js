// Own pictures for things Unicode has no emoji for. Wherever an emoji can go
// (persons.json, places.json, mission "picture"), a token like ":trainer:"
// shows the matching image from img/ instead.
const Pictures = (() => {
  "use strict";

  const custom = {
    ":trainer:": { src: "img/trainer.svg", label: "Fußballtrainer" }
  };
  const tokenPattern = /(:[a-z0-9_]+:)/;

  // Strings and <img> elements for a text that may contain tokens.
  function nodes(text) {
    return String(text).split(tokenPattern).filter(Boolean).map(part => {
      const picture = custom[part];
      if (!picture) return part;
      const image = document.createElement("img");
      image.className = "custom-emoji";
      image.src = new URL(picture.src, document.baseURI).href;
      image.alt = picture.label;
      image.draggable = false;
      return image;
    });
  }

  const fill = (element, text) => element.replaceChildren(...nodes(text));

  // Text for aria-labels and titles: tokens become their names.
  const label = text => String(text).replace(new RegExp(tokenPattern.source, "g"), token => custom[token]?.label ?? token);

  const tokens = () => Object.keys(custom);

  return { nodes, fill, label, tokens };
})();

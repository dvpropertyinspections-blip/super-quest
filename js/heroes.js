/* Four more heroes, and the player's own group first when picking one. Loads after js/n/art.js. */
(function () {
  const H = NQ.A.HEROES, first = window.QUEST_ME?.kind === "girl" ? ["zuri", "nova", "luna", "maya"] : ["kai", "ren", "leo", "omar"];
  Object.assign(H, {
    luna: { name: "Luna the Star Scout", skin: "#f3cfae", skin2: "#dba67e", hair: "#4a2c1d", c1: "#19a7b8", c2: "#0f7787", c3: "#ffd23f", style: "long" },
    maya: { name: "Maya the Inventor", skin: "#b97a50", skin2: "#98603b", hair: "#17110f", c1: "#ff8a3d", c2: "#c95f1a", c3: "#fff1c9", style: "puffs" },
    leo: { name: "Leo the Pirate", skin: "#f6d0ae", skin2: "#dfa982", hair: "#e0b04a", c1: "#46557c", c2: "#2d3857", c3: "#ff7a4d", style: "spiky" },
    omar: { name: "Omar the Explorer", skin: "#a86f47", skin2: "#875333", hair: "#1b1412", c1: "#3aa655", c2: "#26763a", c3: "#ffe08a", style: "short" }
  });
  const all = { ...H }, order = [...first, ...Object.keys(all).filter(k => !first.includes(k))]; for (const k in H) delete H[k]; for (const k of order) H[k] = all[k];
})();

/* PlayStation trophies — renders GAMES from playstation-games.js. */
const PLAT_ICON = "Images/plat.png";
const PLATINUM_BADGES = { yes: "Platinum", no: "No platinum yet", none: "" };

function platIcon() {
  return el("img", { className: "ps-plat", src: PLAT_ICON, alt: "" });
}

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function bar(label, done, total, extra) {
  const percent = total ? Math.floor((done / total) * 1000) / 10 : 0; // floor: 100% only when complete
  const fill = el("div", { className: "ps-bar__fill" });
  fill.style.width = `${percent}%`;
  return el("div", { className: `ps-bar${extra ? " ps-bar--extra" : ""}` },
    el("span", { textContent: label }),
    el("div", { className: "ps-bar__track" }, fill),
    el("span", { className: "ps-bar__value", textContent: `${percent}% (${done}/${total})` }));
}

function packCount(pack) {
  if (pack.trophies) {
    return { earned: pack.trophies.filter(([, done]) => done).length, total: pack.trophies.length };
  }
  const total = pack.total || 0;
  return { earned: Math.min(pack.earned || 0, total), total };
}

function count(list) {
  const packs = list.flatMap((game) => game.packs || []).map(packCount);
  const goals = list.flatMap((game) => game.goals || []);
  const sum = (key) => packs.reduce((value, pack) => value + pack[key], 0);
  return { earned: sum("earned"), total: sum("total"), goalsDone: goals.filter(([, done]) => done).length, goals: goals.length };
}

function packSection(pack) {
  if (pack.trophies) return checklist(pack.name, pack.trophies);
  const { earned, total } = packCount(pack);
  return el("section", { className: "ps-pack" },
    el("h4", {}, pack.name, el("span", { textContent: `${earned}/${total}` })));
}
function bars(list) {
  const c = count(list);
  return [
    bar("All trophies", c.earned, c.total),
    bar("With my goals", c.earned + c.goalsDone, c.total + c.goals, true),
  ];
}

function checklist(title, items, isGoals) {
  const done = items.filter(([, isDone]) => isDone).length;
  return el("section", { className: `ps-pack${isGoals ? " ps-pack--goals" : ""}` },
    el("h4", {}, title, el("span", { textContent: `${done}/${items.length}` })),
    el("ul", { className: "ps-items" }, ...items.map(([name, isDone]) =>
      el("li", { className: isDone ? "is-done" : "" },
        el("span", { className: "ps-mark", textContent: isDone ? "✓" : "" }),
        el("span", { textContent: name })))));
}

const FILTERS = {
  All: () => true,
  Completed: (game) => isComplete(game),
  Uncompleted: (game) => !isComplete(game),
  Platinum: (game) => platinumState(game) === "yes",
  "Non-platinum": (game) => platinumState(game) !== "yes",
};
let activeFilter = "All";

function isComplete(game) {
  const { earned, total } = count([game]);
  return total > 0 && earned === total;
}

function platinumState(game) {
  const first = game.packs?.[0]?.trophies?.[0];
  if (game.platinum === "none" || !first) return game.platinum || "none";
  return first[1] ? "yes" : "no";
}

function gameCard(game) {
  const platinum = platinumState(game);
  const hero = el("div", { className: "ps-hero" });
  if (game.cover) {
    const image = el("img", { className: "ps-cover", src: game.cover, alt: "" });
    image.onerror = () => image.remove();
    hero.append(image);
  }
  hero.append(el("div", { className: "ps-hero__content" },
    el("h3", {}, game.title),
    el("p", { className: "ps-badge", textContent: PLATINUM_BADGES[platinum] }),
    ...bars([game]),
    ...(game.reason && !isComplete(game)
      ? [el("p", { className: "ps-reason", textContent: `Not completed: ${game.reason}` })]
      : [])));

  const card = el("article", { className: `ps-game${platinum === "yes" ? " has-plat" : ""}` },
    hero,
    el("details", {},
      el("summary", { textContent: "Trophies and goals" }),
      ...(game.packs || []).map(packSection),
      ...(game.goals?.length ? [checklist("My goals", game.goals, true)] : [])));

    if (platinum !== "none" && game.packs?.[0]?.trophies) {
    const tile = card.querySelector(".ps-items li");
    tile?.classList.add("is-platinum");
    tile?.querySelector(".ps-mark").replaceChildren(platIcon());
  }
  if (platinum === "yes") card.querySelector(".ps-badge").prepend(platIcon());
  return card;
}

function render() {
  document.getElementById("ps-filters")?.remove();
  document.getElementById("ps-nav")?.remove();

  const platinums = GAMES.filter(FILTERS.Platinum).length;
  const possible = GAMES.filter((game) => platinumState(game) !== "none").length;
  const summary = document.getElementById("ps-summary");
  summary.replaceChildren(...bars(GAMES), el("p", { textContent: `Platinums: ${platinums} of ${possible}` }));

  const filters = el("div", { id: "ps-filters" }, ...Object.entries(FILTERS).map(([name, test]) =>
    el("button", {
      type: "button",
      className: name === activeFilter ? "is-active" : "",
      textContent: `${name} (${GAMES.filter(test).length})`,
      onclick: () => { activeFilter = name; render(); },
    })));
  summary.after(filters);

  summary.querySelector("p").prepend(platIcon());
  filters.children[Object.keys(FILTERS).indexOf("Platinum")].prepend(platIcon());

  const sorted = GAMES.filter(FILTERS[activeFilter]).sort((a, b) =>
    a.series.localeCompare(b.series, undefined, { sensitivity: "base" }) || a.number - b.number);

  let current = "";
  const nodes = [];
  const links = [];
  sorted.forEach((game) => {
    const key = game.series.toLowerCase();
    if (key !== current) {
      const id = `series-${links.length}`;
      nodes.push(el("h2", { id, textContent: game.series }));
      links.push(el("a", { href: `#${id}`, textContent: game.series }));
      current = key;
    }
    nodes.push(gameCard(game));
  });
  if (!nodes.length) nodes.push(el("p", { textContent: "No games in this filter." }));

  const list = document.getElementById("ps-list");
  list.replaceChildren(...nodes);
  list.before(el("nav", { id: "ps-nav", ariaLabel: "Series" }, ...links));
}

document.addEventListener("DOMContentLoaded", render);
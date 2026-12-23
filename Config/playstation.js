/* PlayStation trophies — renders GAMES from playstation-games.js. */
const PLATINUM_BADGES = { yes: "🏆 Platinum", no: "No platinum yet", none: "" };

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

function gameCard(game) {
  const hero = el("div", { className: "ps-hero" });
  if (game.cover) {
    const image = el("img", { className: "ps-cover", src: game.cover, alt: "" });
    image.onerror = () => image.remove();
    hero.append(image);
  }
  hero.append(el("div", { className: "ps-hero__content" },
    el("h3", {}, game.title),
    el("p", { className: "ps-badge", textContent: PLATINUM_BADGES[game.platinum] }),
    ...bars([game]),
    ...(game.reason && count([game]).earned < count([game]).total
      ? [el("p", { className: "ps-reason", textContent: `Not completed: ${game.reason}` })]
      : [])));

  return el("article", { className: `ps-game${game.platinum === "yes" ? " has-plat" : ""}` },
    hero,
    el("details", {},
      el("summary", { textContent: "Trophies and goals" }),
      ...(game.packs || []).map(packSection),
      ...(game.goals?.length ? [checklist("My goals", game.goals, true)] : [])));
}

function render() {
  const platinums = GAMES.filter((game) => game.platinum === "yes").length;
  const possible = GAMES.filter((game) => game.platinum !== "none").length;
  document.getElementById("ps-summary").replaceChildren(
    ...bars(GAMES), el("p", { textContent: `Platinums: ${platinums} of ${possible}` }));

  const sorted = [...GAMES].sort((a, b) =>
    a.series.localeCompare(b.series, undefined, { sensitivity: "base" }) || a.number - b.number);

  let current = "";
  const nodes = [];
  sorted.forEach((game) => {
    const key = game.series.toLowerCase();
    if (key !== current) nodes.push(el("h2", { textContent: game.series }));
    current = key;
    nodes.push(gameCard(game));
  });
  document.getElementById("ps-list").replaceChildren(...nodes);
    const links = nodes.filter((node) => node.tagName === "H2").map((heading, index) => {
    heading.id = `series-${index}`;
    return el("a", { href: `#${heading.id}`, textContent: heading.textContent });
  });
  const nav = el("nav", { id: "ps-nav", ariaLabel: "Series" }, ...links);
  document.getElementById("ps-list").before(nav);
}

document.addEventListener("DOMContentLoaded", render);
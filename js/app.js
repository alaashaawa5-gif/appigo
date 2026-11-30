
const grid = document.querySelector("#game-grid");
const newGrid = document.querySelector("#new-grid");
const searchInput = document.querySelector("#game-search");
const emptyState = document.querySelector("#empty-state");
const count = document.querySelector("#result-count");
const staticHomeCards = grid?.innerHTML || "";
const staticNewCards = newGrid?.innerHTML || "";

let games = [];
let activeCategory = "All";

const PAGE_SIZE = 48;
let visibleCount = PAGE_SIZE;
let filteredGames = [];

const palettes = [
  "linear-gradient(135deg,#24432c,#18251d)",
  "linear-gradient(135deg,#27364b,#171f2b)",
  "linear-gradient(135deg,#4a3024,#211915)",
  "linear-gradient(135deg,#3a2b4b,#1e1928)",
  "linear-gradient(135deg,#244344,#142526)"
];

// Emoji collections by category
const categoryIcons = {
  Puzzle: ["🧩", "🔷", "🧠", "🔢", "🎯", "💎", "🧊", "🧱"],
  Arcade: ["🎮", "👾", "🕹️", "⭐", "🚀", "🎯", "⚡", "💥"],
  Action: ["⚔️", "🥷", "🛡️", "💣", "🔥", "🏹", "🤖", "💥"],
  Racing: ["🏎️", "🏁", "🚗", "🏍️", "🚙", "🏎️", "🛞", "🚦"],
  Sports: ["🏀", "⚽", "🏈", "🎾", "🏆", "🥊", "🏐", "🎳"],
  Adventure: ["🗺️", "🌍", "🧭", "🏝️", "🐉", "⛺", "🚀", "💎"],
  Simulation: ["🏗️", "🏡", "🚜", "✈️", "🏭", "🚂", "🌆", "🔧"],
  Strategy: ["♟️", "🏰", "👑", "🛡️", "⚔️", "🎖️", "🧠", "🏹"]
};

const keywordIcons = [
  [/car|racing|drift|drive|truck|motor|bike/i, ["🏎️", "🚗", "🏍️", "🚙"]],
  [/football|soccer/i, ["⚽", "🥅"]],
  [/basket|hoop/i, ["🏀"]],
  [/tennis/i, ["🎾"]],
  [/golf/i, ["⛳"]],
  [/chess/i, ["♟️"]],
  [/pool|billiard/i, ["🎱"]],
  [/fishing|fish/i, ["🎣", "🐟"]],
  [/cooking|chef|restaurant|pizza/i, ["🍕", "👨‍🍳", "🍔"]],
  [/farm|garden|grow/i, ["🌱", "🌻", "🚜"]],
  [/zombie|monster|horror/i, ["🧟", "👹", "💀"]],
  [/ninja|samurai/i, ["🥷", "⚔️"]],
  [/space|planet|galaxy/i, ["🚀", "🪐", "👽"]],
  [/airplane|flight|pilot/i, ["✈️", "🛩️"]],
  [/snake/i, ["🐍"]],
  [/bird/i, ["🐦", "🦅"]],
  [/dog/i, ["🐶"]],
  [/cat/i, ["🐱"]],
  [/block|brick/i, ["🧱", "🟦"]],
  [/bubble/i, ["🫧", "🔵"]],
  [/fruit|slice/i, ["🍉", "🍎", "🍊"]],
  [/word|letter|crossword/i, ["🔤", "📚"]],
  [/number|math|2048/i, ["🔢", "➗"]],
  [/war|battle|combat/i, ["⚔️", "🛡️", "💥"]],
  [/run|runner|jump/i, ["🏃", "👟", "🦘"]]
];

function inferCategory(game) {
  const text = [
    game.title,
    ...(Array.isArray(game.genres) ? game.genres : []),
    ...(Array.isArray(game.tags) ? game.tags : [])
  ].join(" ").toLowerCase();
  if (/racing|race|driv|car game|motor|bike|truck|parking|drift/.test(text)) return "Racing";
  if (/sport|football|soccer|basketball|tennis|golf|billiard|pool game|volleyball|baseball|cricket/.test(text)) return "Sports";
  if (/strategy|tower defense|chess|war game|defense|tactics/.test(text)) return "Strategy";
  if (/puzzle|mahjong|match|merge|brain|logic|block|word game|number|tile|sort/.test(text)) return "Puzzle";
  if (/simulation|simulator|tycoon|cooking|restaurant|farm|management|building|decorate/.test(text)) return "Simulation";
  if (/adventure|quest|story|escape|hidden object|explor|role.?play/.test(text)) return "Adventure";
  if (/action|shooter|shooting|fight|combat|zombie|survival|platformer/.test(text)) return "Action";
  return "Arcade";
}

function getGameImage(game) {
  const images = Array.isArray(game.images) ? game.images : [];
  const candidate = images[0] || game.imageUrl || game.thumbnail || game.image || "";
  const value = typeof candidate === "string" ? candidate : (candidate && (candidate.url || candidate.src)) || "";
  try {
    const url = new URL(String(value).trim());
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function normalizeGameRecord(raw) {
  const genres = Array.isArray(raw.genres) ? raw.genres : [];
  const sourceTags = Array.isArray(raw.tags) ? raw.tags : [];
  const tags = [...new Set([...genres, ...sourceTags].map(tag => String(tag).trim()).filter(Boolean))];
  const category = inferCategory({ ...raw, genres, tags });
  const embedMatch = String(raw.embed || "").match(/src=['"]([^'"]+)['"]/i);
  const embedUrl = String(raw.gameURL || (embedMatch && embedMatch[1]) || "").trim();
  const title = String(raw.title || raw.name || "Untitled Game").trim();
  const genreText = genres.slice(0, 3).map(x => String(x).replace(/-/g, " ")).join(", ") || category.toLowerCase();
  const tagText = sourceTags.slice(0, 3).map(x => String(x).replace(/-/g, " ")).join(", ") || genreText;
  const overview = `${title} is a ${category.toLowerCase()} browser game built around ${genreText}. Its themes include ${tagText}. Explore the game's mechanics, take on its challenges, and see how your progress develops as you play.`;
  const rawControls = String(raw.howToPlayText || "").toLowerCase();
  const howToPlay = /mouse|tap|touch|click/.test(rawControls)
    ? "Use mouse clicks on a computer or tap the screen on a touch device to navigate and interact with the game."
    : "Follow the on-screen prompts and use the available game controls to complete objectives and progress through each challenge.";
  const emojiByCategory = { Racing: "🏎️", Sports: "🏆", Strategy: "♟️", Puzzle: "🧩", Simulation: "🏗️", Adventure: "🗺️", Action: "⚔️", Arcade: "🎮" };
  return {
    ...raw,
    id: String(raw.id || raw.slug || ""),
    title,
    category,
    tags,
    overview,
    shortDescription: `A ${category.toLowerCase()} browser game featuring ${genreText} and ${tagText}. Explore its mechanics and take on new challenges on Appigo.`,
    howToPlay,
    controls: howToPlay,
    embedUrl,
    sourceUrl: raw.playgamaGameUrl || "",
    status: embedUrl ? "ready" : "guide",
    players: raw.players || (tags.some(tag => /multi.?player/i.test(tag)) ? "Multiplayer" : "Browser"),
    emoji: raw.emoji || emojiByCategory[category],
    imageUrl: getGameImage(raw),
    sourceDescriptionLength: String(raw.description || "").length
  };
}

function findGameRecords(value, depth = 0) {
  if (depth > 5 || value == null) return [];
  if (Array.isArray(value)) {
    const records = value.filter(item => item && typeof item === "object" && !Array.isArray(item) && item.id && (item.title || item.name));
    if (records.length) return records;
    for (const child of value) {
      const found = findGameRecords(child, depth + 1);
      if (found.length) return found;
    }
    return [];
  }
  if (typeof value === "object") {
    for (const key of ["games", "items", "data", "results", "catalog", "entries", "records", "list"]) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        const found = findGameRecords(value[key], depth + 1);
        if (found.length) return found;
      }
    }
    const values = Object.values(value);
    const keyedRecords = values.filter(item => item && typeof item === "object" && !Array.isArray(item) && item.id && (item.title || item.name));
    if (keyedRecords.length && keyedRecords.length === values.length) return keyedRecords;
    for (const child of values) {
      const found = findGameRecords(child, depth + 1);
      if (found.length) return found;
    }
  }
  return [];
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// Stable hash: same game always gets the same icon
function hashString(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function gameIcon(game) {
  const title = String(game.title || "");

  for (const [pattern, icons] of keywordIcons) {
    if (pattern.test(title)) {
      return icons[hashString(title) % icons.length];
    }
  }

  const icons = categoryIcons[game.category] || ["🎮", "⭐", "🎯"];
  return icons[hashString(title) % icons.length];
}

function normalizeText(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function normalizeUrl(value = "") {
  try {
    const url = new URL(value);
    return (url.hostname + url.pathname)
      .toLowerCase()
      .replace(/\/+$/, "");
  } catch {
    return "";
  }
}

// Prefer playable versions when duplicate games exist
function deduplicateGames(list) {
  const sorted = list
    .map((game, index) => ({ game, index }))
    .sort((a, b) => {
      const aReady = a.game.status === "ready" && a.game.embedUrl ? 1 : 0;
      const bReady = b.game.status === "ready" && b.game.embedUrl ? 1 : 0;
      return bReady - aReady || a.index - b.index;
    });

  const seenTitles = new Set();
  const seenUrls = new Set();
  const result = [];

  for (const item of sorted) {
    const game = item.game;
    const titleKey = normalizeText(game.title);
    const urlKey = normalizeUrl(game.embedUrl);

    if (!titleKey || seenTitles.has(titleKey)) continue;
    if (urlKey && seenUrls.has(urlKey)) continue;

    seenTitles.add(titleKey);
    if (urlKey) seenUrls.add(urlKey);

    result.push(item);
  }

  // Restore original catalog order
  return result
    .sort((a, b) => a.index - b.index)
    .map(item => item.game);
}

function gameCard(game, index = 0) {
  const link = `/game/${encodeURIComponent(game.id)}/`;
  const isReady = game.status === "ready" && Boolean(game.embedUrl);

  const image = game.imageUrl || getGameImage(game);
  return `
    <a class="game-card" href="${link}">
      <div class="game-thumb ${image ? "has-image" : ""}" style="background:${palettes[index % palettes.length]}">
        ${image
          ? `<img class="game-thumb-image" src="${escapeHtml(image)}" alt="${escapeHtml(game.title)}" loading="lazy" decoding="async">`
          : `<span class="game-emoji" aria-hidden="true">${gameIcon(game)}</span>`}
        <span class="game-badge">${isReady ? "PLAY NOW" : "GUIDE READY"}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(game.title)}</h3>
        <div class="card-meta">
          <span>${escapeHtml(game.category)}</span>
          <span>${escapeHtml(game.players || "Browser")}</span>
        </div>
        <span class="card-cta">${isReady ? "PLAY GAME →" : "VIEW GAME →"}</span>
      </div>
    </a>
  `;
}

// Create a lightweight Load More button
let loadMoreButton = null;

if (grid) {
  loadMoreButton = document.createElement("button");
  loadMoreButton.type = "button";
  loadMoreButton.textContent = "LOAD MORE GAMES";
  loadMoreButton.style.cssText = `
    display:none;
    margin:24px auto;
    padding:14px 28px;
    background:#24432c;
    color:#fff;
    border:0;
    border-radius:8px;
    font-weight:700;
    cursor:pointer;
    max-width:90%;
  `;

  grid.insertAdjacentElement("afterend", loadMoreButton);

  loadMoreButton.addEventListener("click", () => {
    visibleCount += PAGE_SIZE;
    renderCards();
  });
}

function renderCards() {
  if (!grid) return;

  const query = (searchInput?.value || "").trim();
  if (activeCategory === "All" && !query && staticHomeCards.includes('class="game-card"')) {
    grid.innerHTML = staticHomeCards;
    if (loadMoreButton) loadMoreButton.style.display = "none";
    return;
  }

  const visibleGames = filteredGames.slice(0, visibleCount);

  grid.innerHTML = visibleGames
    .map((game, index) => gameCard(game, index))
    .join("");

  if (loadMoreButton) {
    const hasMore = visibleCount < filteredGames.length;
    loadMoreButton.style.display = hasMore ? "block" : "none";

    if (hasMore) {
      loadMoreButton.textContent =
        `LOAD MORE GAMES (${filteredGames.length - visibleCount} LEFT)`;
    }
  }
}

function render() {
  const q = normalizeText(searchInput?.value || "");

  filteredGames = games.filter((game) => {
    const matchesCat =
      activeCategory === "All" || game.category === activeCategory;

    const haystack = normalizeText(
      `${game.title} ${game.category} ${game.shortDescription || ""} ${(game.tags || []).join(" ")}`
    );

    return matchesCat && haystack.includes(q);
  });

  visibleCount = PAGE_SIZE;
  renderCards();

  if (count) {
    count.textContent =
      `${filteredGames.length} ${filteredGames.length === 1 ? "game" : "games"}`;
  }

  if (emptyState) {
    emptyState.classList.toggle("hidden", filteredGames.length > 0);
  }
}

const initialQuery = new URLSearchParams(location.search).get("q");

if (initialQuery && searchInput) {
  searchInput.value = initialQuery;
}

fetch("/data/playgama-games.json")
  .then((response) => {
    if (!response.ok) throw new Error("Could not load game catalog");
    return response.json();
  })
  .then((data) => {
    const originalGames = findGameRecords(data).map(normalizeGameRecord);

    games = deduplicateGames(originalGames);

    // Latest games are also deduplicated
    const latest = [...games]
      .sort((a, b) => (b.addedAt || "").localeCompare(a.addedAt || ""))
      .slice(0, 4);

    if (newGrid && !staticNewCards.includes('class="game-card"')) {
      newGrid.innerHTML = latest
        .map((game, index) => gameCard(game, index))
        .join("");
    }

    render();

    console.log("Original games:", originalGames.length);
    console.log("Unique games:", games.length);
    console.log("Duplicates skipped:", originalGames.length - games.length);
  })
  .catch(() => {
    if (grid) {
      grid.innerHTML =
        '<p class="muted">Game catalog could not be loaded. Check /data/playgama-games.json.</p>';
    }
  });

searchInput?.addEventListener("input", render);

document.querySelectorAll(".category-chip").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".category-chip").forEach((item) => {
      item.classList.remove("selected");
    });

    button.classList.add("selected");
    activeCategory = button.dataset.category || "All";
    render();
  });
});

document.querySelector("#menu-toggle")?.addEventListener("click", () => {
  document.querySelector(".main-nav")?.classList.toggle("open");
});

const yearEl = document.querySelector("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

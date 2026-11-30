// ==========================================
// Appigo Game Page
// Supports clean URLs + old query URLs
// ==========================================

const params = new URLSearchParams(location.search);

// 1) Old URL: /game/?id=game-id
const queryId = params.get("id");

// 2) Clean URL: /game/game-id/
const pathParts = location.pathname.split("/").filter(Boolean);
const pathId = pathParts.length >= 2 && pathParts[0] === "game"
  ? pathParts[1]
  : null;

// 3) Generated static page: body data-game-id
const bodyId = document.body.dataset.gameId;

// Prefer generated page ID, then clean URL, then old query URL
const id = bodyId || pathId || queryId;

const frame = document.querySelector("#game-frame");
const placeholder = document.querySelector("#player-placeholder");
const shell = document.querySelector("#player-shell");
const fullscreen = document.querySelector("#fullscreen-button");
const sourceLink = document.querySelector("#open-source");

const palettes = [
  "linear-gradient(135deg,#24432c,#18251d)",
  "linear-gradient(135deg,#27364b,#171f2b)",
  "linear-gradient(135deg,#4a3024,#211915)",
  "linear-gradient(135deg,#3a2b4b,#1e1928)",
  "linear-gradient(135deg,#244344,#142526)"
];

// Escape HTML
function esc(s = "") {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// Clean URL for a game
function gameUrl(gameId) {
  return `/game/${encodeURIComponent(gameId)}/`;
}

// Set canonical URL
function setCanonical(url) {
  let canonical = document.querySelector('link[rel="canonical"]');

  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
  }

  canonical.href = url;
}

// Inject Schema
function injectSchema(game, canonicalUrl) {
  const oldSchema = document.querySelector("#game-schema");
  if (oldSchema) oldSchema.remove();

  const faqEntities = (game.faq || []).map((item) => ({
    "@type": "Question",
    "name": item.q,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": item.a
    }
  }));

  const schemaData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoGame",
        "name": game.title,
        "genre": game.category,
        "gamePlatform": "Web Browser",
        "applicationCategory": "Game",
        "operatingSystem": "Any",
        "description": game.shortDescription || game.overview || "",
        "url": canonicalUrl
      },
      ...(faqEntities.length ? [{
        "@type": "FAQPage",
        "mainEntity": faqEntities
      }] : [])
    ]
  };

  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.id = "game-schema";
  script.textContent = JSON.stringify(schemaData);
  document.head.appendChild(script);
}

// Render game information sections
function renderSections(game) {
  const container = document.querySelector("#game-sections");
  if (!container) return;

  const blocks = [];

  if (game.overview) {
    blocks.push(`<h3>Overview</h3><p>${esc(game.overview)}</p>`);
  }

  if (game.howToPlay) {
    blocks.push(`<h3>How to Play</h3><p>${esc(game.howToPlay)}</p>`);
  }

  if (game.tips) {
    blocks.push(`<h3>Tips & Strategy</h3><p>${esc(game.tips)}</p>`);
  }

  if (Array.isArray(game.faq) && game.faq.length) {
    const faqHtml = game.faq.map((f) => `
      <div class="faq-item">
        <h4>${esc(f.q)}</h4>
        <p>${esc(f.a)}</p>
      </div>
    `).join("");

    blocks.push(
      `<h3>Frequently Asked Questions</h3>
       <div class="faq-list">${faqHtml}</div>`
    );
  }

  container.innerHTML = blocks.join("");
}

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

// Load games database
if (bodyId) {
  const staticEmbedUrl = document.body.dataset.gameEmbedUrl || "";
  let embedLoaded = false;
  if (staticEmbedUrl && frame && placeholder) {
    try {
      const url = new URL(staticEmbedUrl);
      if (url.protocol === "https:") {
        frame.src = url.href;
        frame.classList.remove("hidden");
        placeholder.classList.add("hidden");
        const playerLabel = document.querySelector("#player-label");
        if (playerLabel) playerLabel.textContent = "Playing now";
        embedLoaded = true;
      }
    } catch (_) {
      embedLoaded = false;
    }
  }
  if (!embedLoaded) {
    const playerLabel = document.querySelector("#player-label");
    if (playerLabel) playerLabel.textContent = "Guide & preview mode";
  }
} else {
fetch("/data/games-index.json")
  .then((r) => {
    if (!r.ok) throw new Error("Failed to load games");
    return r.json();
  })
  .then((data) => {
    const games = findGameRecords(data).map(normalizeGameRecord);

    // FIX: Do not fall back to games[0] if the ID is incorrect
    const game = games.find((g) => g.id === id);

    if (!game) {
      document.title = "Game Not Found — Appigo";

      const titleEl = document.querySelector("#game-title");
      if (titleEl) titleEl.textContent = "Game not found";

      const label = document.querySelector("#player-label");
      if (label) label.textContent = "Game not found";

      if (placeholder) placeholder.classList.remove("hidden");
      if (frame) frame.classList.add("hidden");

      const headingEl = document.querySelector("#placeholder-heading");
      const textEl = document.querySelector("#placeholder-text");

      if (headingEl) headingEl.textContent = "Game Not Found";
      if (textEl) {
        textEl.textContent = "We couldn't find this game. Please browse our game collection.";
      }

      setCanonical(`${location.origin}/game/`);
      return;
    }

    // Generated clean-URL pages already contain complete SEO metadata in static HTML.
    // Keep the runtime fallback only for the legacy /game/?id= URL.
    const canonicalUrl = `${location.origin}${gameUrl(game.id)}`;
    if (!bodyId) {
      setCanonical(canonicalUrl);

      const pageTitle = `${game.title} — Play Free Online on Appigo`;
      const metaDesc = game.shortDescription ||
        `Play ${game.title} online for free on Appigo. Learn controls, gameplay tips, and strategies.`;

      document.title = pageTitle;
      const descTag = document.querySelector('meta[name="description"]');
      if (descTag) descTag.content = metaDesc;
    }

    // Breadcrumbs and game details
    const crumbTitle = document.querySelector("#crumb-title");
    const crumbCategory = document.querySelector("#crumb-category");
    const titleEl = document.querySelector("#game-title");
    const categoryEl = document.querySelector("#game-category");
    const playersEl = document.querySelector("#game-players");
    const controlsEl = document.querySelector("#game-controls");

    if (crumbTitle) crumbTitle.textContent = game.title;
    if (crumbCategory) crumbCategory.textContent = game.category || "Games";
    if (titleEl) titleEl.textContent = game.title;
    if (categoryEl) categoryEl.textContent = game.category || "—";
    const sidebarCategoryEl = document.querySelector("#game-category-side");
    if (sidebarCategoryEl) sidebarCategoryEl.textContent = game.category || "—";
    if (playersEl) playersEl.textContent = game.players || "Single Player";
    if (controlsEl) controlsEl.textContent = game.controls || "Keyboard / Mouse";

    const iconEl = document.querySelector("#placeholder-icon");
    if (iconEl) iconEl.textContent = game.emoji || "🎮";

    // Static generated pages already contain guide content and JSON-LD.
    // Only legacy query-string pages need these runtime fallbacks.
    if (!bodyId) {
      renderSections(game);
      injectSchema(game, canonicalUrl);
    }

    // Tags
    const tagsEl = document.querySelector("#game-tags");
    if (tagsEl) {
      tagsEl.innerHTML = (game.tags || [])
        .map((t) => `<span class="tag">${esc(t)}</span>`)
        .join("");
    }

    // Game player
    let embedLoaded = false;

    if (game.status === "ready" && game.embedUrl && frame && placeholder) {
      try {
        const u = new URL(game.embedUrl);

        if (u.protocol === "https:") {
          frame.src = u.href;
          frame.classList.remove("hidden");
          placeholder.classList.add("hidden");

          const playerLabel = document.querySelector("#player-label");
          if (playerLabel) playerLabel.textContent = "Playing now";

          embedLoaded = true;
        }
      } catch (_) {
        embedLoaded = false;
      }
    }

    // Guide / preview mode if game is not playable
    if (!embedLoaded) {
      const playerLabel = document.querySelector("#player-label");
      const headingEl = document.querySelector("#placeholder-heading");
      const textEl = document.querySelector("#placeholder-text");

      if (playerLabel) playerLabel.textContent = "Guide & preview mode";

      if (headingEl) {
        headingEl.textContent = `${game.title} — Guide`;
      }

      if (textEl) {
        textEl.innerHTML =
          `This game guide is available on Appigo. ` +
          `We are working to make the game playable directly here.`;
      }

      if (frame) frame.classList.add("hidden");
      if (placeholder) placeholder.classList.remove("hidden");
    }

    // Source link
    if (sourceLink) {
      if (game.sourceUrl) {
        sourceLink.href = game.sourceUrl;
        sourceLink.classList.remove("hidden");
      } else {
        sourceLink.classList.add("hidden");
      }
    }

    // Legacy pages build related links at runtime. Generated pages keep
    // their pre-rendered, category-matched related links from the HTML.
    if (!bodyId) {
      const sameCat = games.filter(
        (g) => g.id !== game.id && g.category === game.category
      );
      const others = games.filter(
        (g) => g.id !== game.id && g.category !== game.category
      );
      const related = [...sameCat, ...others].slice(0, 4);
      const relatedGrid = document.querySelector("#related-grid");

      if (relatedGrid) {
        relatedGrid.innerHTML = related
          .map((g, i) => `
            <a class="game-card" href="${gameUrl(g.id)}">
              <div class="game-thumb ${g.imageUrl ? "has-image" : ""}" style="background:${palettes[i % palettes.length]}">
                ${g.imageUrl
                  ? `<img class="game-thumb-image" src="${esc(g.imageUrl)}" alt="${esc(g.title)}" loading="lazy" decoding="async">`
                  : `<span class="game-emoji" aria-hidden="true">${esc(g.emoji || "🎮")}</span>`}
                <span class="game-badge">
                  ${g.status === "ready" && g.embedUrl ? "PLAY NOW" : "GUIDE READY"}
                </span>
              </div>
              <div class="card-body">
                <h3 class="card-title">${esc(g.title)}</h3>
                <div class="card-meta">
                  <span>${esc(g.category || "Games")}</span>
                  <span>${esc(g.players || "Browser")}</span>
                </div>
                <span class="card-cta">VIEW GAME →</span>
              </div>
            </a>
          `)
          .join("");
      }
    }
  })
  .catch(() => {
    const titleEl = document.querySelector("#game-title");
    if (titleEl) titleEl.textContent = "Unable to load game";
  });
}

// Fullscreen
fullscreen?.addEventListener("click", async () => {
  const target = frame?.classList.contains("hidden") ? shell : frame;

  try {
    if (!document.fullscreenElement) {
      await target?.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch (_) {
    const label = document.querySelector("#player-label");
    if (label) {
      label.textContent = "Fullscreen is not available in this browser.";
    }
  }
});

// Footer year
const yearEl = document.querySelector("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

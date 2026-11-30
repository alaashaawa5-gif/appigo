
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const GAMES_FILE = path.join(ROOT, "data", "playgama-games.json");
const TEMPLATE_FILE = path.join(ROOT, "game", "index.html");
const OUTPUT_DIR = path.join(ROOT, "game");

const SITE_URL = "https://appigo.site";

const CATEGORY_KEYWORDS = {
  Racing: ["racing games", "driving games", "car games"],
  Puzzle: ["puzzle games", "brain games", "logic games"],
  Arcade: ["arcade games", "casual games", "classic arcade games"],
  Action: ["action games", "online action games"],
  Simulation: ["simulation games", "simulator games"],
  Adventure: ["adventure games", "adventure challenges"],
  Strategy: ["strategy games", "thinking games"],
  Sports: ["sports games", "online sports games"]
};

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function cleanText(value = "") {
  return String(value).replace(/\s+/g, " ").trim();
}

function makeDescription(game, playable) {
  const source = cleanText(game.shortDescription || game.overview || "");
  const fullText = playable
    ? `Play ${game.title} online on Appigo. ${source}`
    : `Explore the ${game.title} game guide on Appigo. ${source}`;

  // Keep meta descriptions within a useful length without cutting words.
  const limit = 155;
  if (fullText.length <= limit) return fullText;

  const shortened = fullText.slice(0, limit - 1);
  const lastSpace = shortened.lastIndexOf(" ");
  const safeText = lastSpace >= 110
    ? shortened.slice(0, lastSpace)
    : shortened;

  return safeText.trimEnd() + "…";
}

function replaceElement(html, id, content) {
  const pattern = new RegExp(
    `(<([a-z][a-z0-9]*)\\b[^>]*\\bid=["']${id}["'][^>]*>)[\\s\\S]*?(<\/\\2>)`,
    "i"
  );

  return html.replace(pattern, (_, opening, tag, closing) =>
    `${opening}${content}${closing}`
  );
}

function replaceTextElement(html, id, value) {
  return replaceElement(html, id, escapeHtml(value));
}

function makeKeywords(game) {
  const category = game.category || "Games";
  const categoryTerms = CATEGORY_KEYWORDS[category] || [
    `${category.toLowerCase()} games`,
    "online browser games"
  ];

  return [
    game.title,
    `${game.title} game`,
    `play ${game.title} online`,
    ...categoryTerms,
    ...(Array.isArray(game.tags) ? game.tags : [])
  ].filter(Boolean);
}

function makeSections(game, keywords, playable) {
  const title = escapeHtml(game.title);
  const category = escapeHtml(game.category || "Games");
  const description = escapeHtml(
    cleanText(game.overview || game.shortDescription || "")
  );

  const howToPlay = escapeHtml(cleanText(game.howToPlay || ""));
  const controls = escapeHtml(cleanText(game.controls || ""));
  const tips = escapeHtml(cleanText(game.tips || ""));

  const relatedTerms = keywords
    .slice(2, 5)
    .map(escapeHtml)
    .join(", ");

  let html = `
    <section class="seo-intro">
      <h2>${playable ? `Play ${title} Online` : `${title} Game Guide`}</h2>
      ${description ? `<p>${description}</p>` : ""}
      <p>
        ${title} is listed in our ${category} collection.
        Explore its gameplay, instructions and useful tips.
        ${relatedTerms ? `Related topics include ${relatedTerms}.` : ""}
      </p>
    </section>
  `;

  if (howToPlay) {
    html += `
      <section>
        <h2>How to Play ${title}</h2>
        <p>${howToPlay}</p>
      </section>
    `;
  }

  if (controls) {
    html += `
      <section>
        <h2>${title} Controls</h2>
        <p>${controls}</p>
      </section>
    `;
  }

  if (tips) {
    html += `
      <section>
        <h2>${title} Tips and Strategies</h2>
        <p>${tips}</p>
      </section>
    `;
  }

  if (Array.isArray(game.faq) && game.faq.length) {
    const questions = game.faq
      .filter((item) => item && item.q && item.a)
      .map((item) => `
        <div class="faq-item">
          <h3>${escapeHtml(item.q)}</h3>
          <p>${escapeHtml(item.a)}</p>
        </div>
      `)
      .join("");

    if (questions) {
      html += `
        <section class="game-faq">
          <h2>Frequently Asked Questions About ${title}</h2>
          <div class="faq-list">${questions}</div>
        </section>
      `;
    }
  }

  return html;
}

function makeSchema(game, canonical, description) {
  const graph = [
    {
      "@type": "VideoGame",
      "name": game.title,
      "genre": game.category || "Game",
      "gamePlatform": "Web Browser",
      "applicationCategory": "Game",
      "operatingSystem": "Any",
      "description": description,
      "url": canonical,
      ...(game.imageUrl ? { "image": game.imageUrl } : {})
    }
  ];

  if (Array.isArray(game.faq) && game.faq.length) {
    const questions = game.faq
      .filter((item) => item && item.q && item.a)
      .map((item) => ({
        "@type": "Question",
        "name": item.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.a
        }
      }));

    if (questions.length) {
      graph.push({
        "@type": "FAQPage",
        "mainEntity": questions
      });
    }
  }

  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph
  }).replace(/</g, "\\u003c");
}

function makeRelatedGames(game, games) {
  const related = games
    .filter((item) =>
      item.id !== game.id &&
      item.category === game.category &&
      /^[a-z0-9][a-z0-9-]*$/i.test(item.id)
    )
    .slice(0, 4);

  if (!related.length) return "";

  return `
    <section class="games-section related-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow">EXPLORE MORE</p>
          <h2>More ${escapeHtml(game.category || "Games")} Games</h2>
        </div>
      </div>
      <div class="game-grid game-grid-small" id="related-grid">
        ${related.map((item) => `
          <a class="game-card" href="/game/${encodeURIComponent(item.id)}/">
            <div class="game-thumb ${item.imageUrl ? "has-image" : ""}">
              ${item.imageUrl
                ? `<img class="game-thumb-image" src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async">`
                : `<span class="game-emoji" aria-hidden="true">${escapeHtml(item.emoji || "🎮")}</span>`}
            </div>
            <div class="card-body">
              <h3 class="card-title">${escapeHtml(item.title)}</h3>
              <div class="card-meta">
                <span>${escapeHtml(item.category || "Games")}</span>
              </div>
              <span class="card-cta">VIEW GAME →</span>
            </div>
          </a>
        `).join("")}
      </div>
    </section>
  `;
}

function makeHomeCards(games) {
  const seenTitles = new Set();
  const seenEmbeds = new Set();
  const cards = [];

  for (const game of games) {
    const id = String(game.id || "");
    const title = cleanText(game.title || "");
    const embed = cleanText(game.embedUrl || "");
    const titleKey = title.toLowerCase().replace(/[^a-z0-9]/g, "");

    if (
      game.status !== "ready" ||
      !embed ||
      !/^[a-z0-9][a-z0-9-]*$/i.test(id) ||
      !titleKey ||
      seenTitles.has(titleKey) ||
      seenEmbeds.has(embed)
    ) continue;

    seenTitles.add(titleKey);
    seenEmbeds.add(embed);

    const index = cards.length;
    const palettes = [
      "linear-gradient(135deg,#24432c,#18251d)",
      "linear-gradient(135deg,#27364b,#171f2b)",
      "linear-gradient(135deg,#4a3024,#211915)",
      "linear-gradient(135deg,#3a2b4b,#1e1928)",
      "linear-gradient(135deg,#244344,#142526)"
    ];

    cards.push(`
      <a class="game-card" href="/game/${encodeURIComponent(id)}/">
        <div class="game-thumb ${game.imageUrl ? "has-image" : ""}" style="background:${palettes[index % palettes.length]}">
          ${game.imageUrl
            ? `<img class="game-thumb-image" src="${escapeHtml(game.imageUrl)}" alt="${escapeHtml(title)}" loading="lazy" decoding="async">`
            : `<span class="game-emoji" aria-hidden="true">${escapeHtml(game.emoji || "🎮")}</span>`}
          <span class="game-badge">PLAY NOW</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(title)}</h3>
          <div class="card-meta">
            <span>${escapeHtml(game.category || "Games")}</span>
            <span>${escapeHtml(game.players || "Browser")}</span>
          </div>
          <span class="card-cta">PLAY GAME →</span>
        </div>
      </a>
    `);

    if (cards.length >= 48) break;
  }

  return cards.join("");
}

function makeCategoryCards(games, categories, limit = 12) {
  const selected = games.filter((game) =>
    categories.includes(String(game.category || "")) &&
    game.status === "ready" &&
    game.embedUrl
  );
  const cards = [];
  const seen = new Set();
  for (const game of selected) {
    const key = cleanText(game.title).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const id = String(game.id || "");
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(id)) continue;
    cards.push(`<a class="game-card" href="/game/${encodeURIComponent(id)}/">
      <div class="game-thumb ${game.imageUrl ? "has-image" : ""}"><span class="game-badge">PLAY NOW</span>
      ${game.imageUrl
        ? `<img class="game-thumb-image" src="${escapeHtml(game.imageUrl)}" alt="${escapeHtml(game.title)}" loading="lazy" decoding="async">`
        : `<span class="game-emoji" aria-hidden="true">${escapeHtml(game.emoji || "🎮")}</span>`}</div>
      <div class="card-body"><h3 class="card-title">${escapeHtml(game.title)}</h3>
      <div class="card-meta"><span>${escapeHtml(game.category || "Games")}</span><span>${escapeHtml(game.players || "Browser")}</span></div>
      <span class="card-cta">PLAY GAME →</span></div></a>`);
    if (cards.length >= limit) break;
  }
  return cards.join("");
}

function replaceGeneratedRegion(html, startMarker, endMarker, content) {
  const startIndex = html.indexOf(startMarker);
  const endIndex = html.indexOf(endMarker);
  if (startIndex < 0 || endIndex < startIndex) {
    throw new Error("Missing generated homepage region: " + startMarker);
  }
  return html.slice(0, startIndex + startMarker.length) +
    "\n" + content + "\n" + html.slice(endIndex);
}

function generateHomePage(games) {
  const homeFile = path.join(ROOT, "index.html");
  let html = fs.readFileSync(homeFile, "utf8");

  html = replaceGeneratedRegion(html,
    "<!-- APPIGO_HOME_CARDS_START -->", "<!-- APPIGO_HOME_CARDS_END -->",
    makeHomeCards(games));

  html = replaceGeneratedRegion(html,
    "<!-- APPIGO_IMMERSIVE_START -->", "<!-- APPIGO_IMMERSIVE_END -->",
    makeCategoryCards(games, ["Racing", "Simulation", "Sports"], 12));

  const latest = [...games]
    .filter((game) => game.status === "ready" && game.embedUrl)
    .sort((a, b) => String(b.addedAt || "").localeCompare(String(a.addedAt || "")))
    .slice(0, 8);
  html = replaceGeneratedRegion(html,
    "<!-- APPIGO_NEW_START -->", "<!-- APPIGO_NEW_END -->",
    makeHomeCards(latest));

  fs.writeFileSync(homeFile, html, "utf8");
  console.log("Generated static homepage game links and discovery rows.");
}

function generatePage(game, games, template) {
  if (!game.id || !/^[a-z0-9][a-z0-9-]*$/i.test(game.id)) {
    console.log(`Skipped invalid ID: ${game.id || "empty"}`);
    return "skipped";
  }

  const canonical = `${SITE_URL}/game/${game.id}/`;
  const playable = game.status === "ready" && Boolean(game.embedUrl);
  const keywords = makeKeywords(game);
  const description = makeDescription(game, playable);

  const overview = cleanText(game.overview || game.shortDescription || "");
  const howToPlay = cleanText(game.howToPlay || "");

  // Thin pages should not be targeted for indexing.
  const indexable =
    overview.length >= 120 &&
    howToPlay.length >= 40 &&
    Number(game.sourceDescriptionLength || 0) >= 250 &&
    Array.isArray(game.tags) && game.tags.length >= 2;

  const pageTitle = playable
    ? `${game.title} - Play Online Free | Appigo`
    : `${game.title} Game Guide & Tips | Appigo`;

  let html = template;

  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(pageTitle)}</title>`
  );

  html = html.replace(
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${escapeHtml(description)}">`
  );

  const socialImage = game.imageUrl
    ? `<meta property="og:image" content="${escapeHtml(game.imageUrl)}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="${escapeHtml(game.imageUrl)}">`
    : `<meta name="twitter:card" content="summary">`;
  html = html.replace(/<meta\s+name=["']description["'][^>]*>/i, (tag) => tag + "\n" + socialImage);

  html = html.replace(
    /<meta\s+name=["']robots["'][^>]*>/i,
    `<meta name="robots" content="${indexable ? "index, follow" : "noindex, follow"}">`
  );

  // Add canonical only once.
  html = html.replace(
    /<link\s+rel=["']canonical["'][^>]*>\s*/gi,
    ""
  );

  html = html.replace(
    /<\/head>/i,
    `\n<link rel="canonical" href="${canonical}">\n` +
    `<script type="application/ld+json">${makeSchema(game, canonical, description)}</script>\n</head>`
  );

  // Normalize the document language instead of appending duplicate lang attributes.
  html = html.replace(/<html\b([^>]*)>/i, (_, attributes) => {
    const cleanAttributes = attributes.replace(/\s+lang=(["']).*?\1/i, "");
    return `<html${cleanAttributes} lang="en">`;
  });

  html = html.replace(
    /<body([^>]*)>/i,
    `<body$1 data-game-id="${escapeHtml(game.id)}" data-game-embed-url="${escapeHtml(game.embedUrl || "")}">`
  );

  html = replaceTextElement(html, "crumb-category", game.category || "Games");
  html = replaceTextElement(html, "crumb-title", game.title);
  html = replaceTextElement(html, "game-title", game.title);
  html = replaceTextElement(html, "game-category", game.category || "Games");
  html = replaceTextElement(html, "game-players", game.players || "Single Player");
  html = replaceTextElement(html, "game-controls", game.controls || "See game instructions");
  html = replaceTextElement(html, "placeholder-icon", game.emoji || "🎮");
  if (game.imageUrl) {
    html = html.replace(
      /<div class="placeholder-icon" id="placeholder-icon">[\\s\\S]*?<\\/div>/i,
      `<img class="player-cover" src="${escapeHtml(game.imageUrl)}" alt="${escapeHtml(game.title)} game preview" loading="lazy" decoding="async">`
    );
  }

  html = replaceTextElement(
    html,
    "placeholder-heading",
    playable ? `Play ${game.title} Online` : `${game.title} — Coming Soon`
  );

  html = replaceTextElement(
    html,
    "placeholder-text",
    playable
      ? `Start playing ${game.title} online on Appigo.`
      : `This ${game.category || "game"} guide is available on Appigo. The playable version is not available yet.`
  );

  html = replaceElement(
    html,
    "game-sections",
    makeSections(game, keywords, playable)
  );

  const tags = Array.isArray(game.tags)
    ? game.tags.map((tag) =>
        `<span class="tag">${escapeHtml(tag)}</span>`
      ).join("")
    : "";

  html = replaceElement(html, "game-tags", tags);

  // Keep useful related-game links in the original HTML.
  const related = makeRelatedGames(game, games);
  if (related) {
    html = html.replace(
      /<section class="games-section related-section">[\s\S]*?<\/section>/i,
      related
    );
  }

  const outputDir = path.join(OUTPUT_DIR, game.id);
  fs.mkdirSync(outputDir, { recursive: true });

  fs.writeFileSync(
    path.join(outputDir, "index.html"),
    html,
    "utf8"
  );

  console.log(`Generated: ${canonical} (${indexable ? "index" : "noindex"})`);

  return indexable ? "indexable" : "noindex";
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
  if (depth > 5 || value == null) return null;
  if (Array.isArray(value)) {
    const records = value.filter(item => item && typeof item === "object" && !Array.isArray(item) && item.id && (item.title || item.name));
    if (records.length) return records;
    for (const child of value) {
      const found = findGameRecords(child, depth + 1);
      if (found && found.length) return found;
    }
    return null;
  }
  if (typeof value === "object") {
    const preferred = ["games", "items", "data", "results", "catalog", "entries", "records", "list"];
    for (const key of preferred) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        const found = findGameRecords(value[key], depth + 1);
        if (found) return found;
      }
    }
    const values = Object.values(value);
    const keyedRecords = values.filter(item => item && typeof item === "object" && !Array.isArray(item) && item.id && (item.title || item.name));
    if (keyedRecords.length && keyedRecords.length === values.length) return keyedRecords;
    for (const child of values) {
      const found = findGameRecords(child, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

function cleanupStaleGamePages(games) {
  const activeIds = new Set(
    games
      .map(game => String(game && game.id || ""))
      .filter(id => /^[a-z0-9][a-z0-9-]*$/i.test(id))
  );

  for (const entry of fs.readdirSync(OUTPUT_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory() || activeIds.has(entry.name)) continue;
    fs.rmSync(path.join(OUTPUT_DIR, entry.name), { recursive: true, force: true });
  }
}

function generateGameIndex(games) {
  const fields = [
    "id", "title", "category", "tags", "genres", "overview",
    "shortDescription", "howToPlay", "controls", "embedUrl",
    "sourceUrl", "status", "players", "emoji", "imageUrl",
    "sourceDescriptionLength", "addedAt", "faq", "tips"
  ];
  const compact = games.map((game) => {
    const record = {};
    for (const field of fields) {
      if (game[field] !== undefined && game[field] !== null) record[field] = game[field];
    }
    return record;
  });
  const output = path.join(ROOT, "data", "games-index.json");
  const json = JSON.stringify(compact);
  fs.writeFileSync(output, json, "utf8");
  console.log("Generated optimized game index:", compact.length, "games;", Buffer.byteLength(json, "utf8"), "bytes");
}

function main() {
  if (!fs.existsSync(GAMES_FILE)) {
    throw new Error("Cannot find data/playgama-games.json");
  }

  if (!fs.existsSync(TEMPLATE_FILE)) {
    throw new Error("Cannot find game/index.html");
  }

  const data = JSON.parse(fs.readFileSync(GAMES_FILE, "utf8"));
  const games = (findGameRecords(data) || []).map(normalizeGameRecord);
  generateGameIndex(games);
  if (Array.isArray(games) && games.length) {
    console.log("PLAYGAMA_SAMPLE_KEYS:", Object.keys(games[0]).join(", "));
    console.log("PLAYGAMA_SAMPLE_RECORD:", JSON.stringify(games[0]).slice(0, 5000));
  }

  if (!Array.isArray(games) || !games.length) {
    const keys = data && typeof data === "object" ? Object.keys(data).join(", ") : typeof data;
    throw new Error("Could not locate game records in data/playgama-games.json");
  }

  const template = fs.readFileSync(TEMPLATE_FILE, "utf8");
  cleanupStaleGamePages(games);

  let generated = 0;
  let indexable = 0;
  let noindex = 0;
  let skipped = 0;

  const seen = new Set();

  for (const game of games) {
    if (!game || seen.has(game.id)) {
      skipped++;
      continue;
    }

    seen.add(game.id);

    const result = generatePage(game, games, template);

    if (result === "indexable") {
      generated++;
      indexable++;
    } else if (result === "noindex") {
      generated++;
      noindex++;
    } else {
      skipped++;
    }
  }

  generateHomePage(games);

  console.log("\n========== APPIGO SEO BUILD ==========");
  console.log(`Total games: ${games.length}`);
  console.log(`Generated pages: ${generated}`);
  console.log(`Indexable pages: ${indexable}`);
  console.log(`Noindex pages: ${noindex}`);
  console.log(`Skipped / duplicate: ${skipped}`);
  console.log("======================================");
}

main();

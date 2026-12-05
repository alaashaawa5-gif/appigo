# Appigo Premium Game Shortlist — Research Only

Branch: `feature/premium-game-library-foundation`

Status: **Candidates only. Nothing in this file is approved for production or deployed.** The existing `data/playgama-games.json` remains untouched.

## Acceptance gates (all required before import)

1. Written partner approval or an active publisher agreement covering Appigo's commercial website use.
2. Explicit iframe/embed permission for the Appigo domain; no external redirect during play.
3. Working desktop and mobile tests; verify actual gameplay, load time, fullscreen, controls, and orientation.
4. Genuine multiplayer must be confirmed in a live test; a "Multiplayer" catalog label alone is not enough.
5. Image/thumbnail usage rights confirmed.
6. Store source game ID, canonical embed URL, thumbnail URL, license/approval reference, and test date.
7. Create original Appigo title, description, controls, FAQs, and category copy. Do not copy source descriptions.

## First candidate batch — Famobi catalog

All titles below were visible in Famobi's public catalog at research time. The public catalog confirms a WebGL section and separate Sports, Racing, and Multiplayer categories. **Catalog presence is not commercial embedding permission.** Famobi says iframe use must be unlocked individually, and its terms require prior written approval for commercial use. Partner monetization eligibility and iframe authorization are separate checks.

| # | Candidate | Appigo category | Why it is shortlisted | Verification still required |
|---:|---|---|---|---|
| 1 | 8 Ball Billiards Classic | Billiards & Pool | Recognizable pool title | iframe unlock, commercial approval, image rights, gameplay test |
| 2 | Billiard Blitz Challenge | Billiards & Pool | Dedicated billiards game | same |
| 3 | 8Ball Online | Multiplayer Pool | Listed in Famobi Multiplayer category | Confirm real live opponents, iframe unlock, commercial approval |
| 4 | Truck Trials | Truck & Off-road | WebGL catalog title | Confirm gameplay quality, iframe unlock, commercial approval |
| 5 | Bus Parking 3D | Bus Simulator | WebGL driving/parking title | same |
| 6 | Asphalt Speed Racing 3D | Car Racing | WebGL racing title | same |
| 7 | 3D Basketball | 3D Sports | WebGL sports title | same |
| 8 | 3D Darts | 3D Sports | WebGL sports title | same |
| 9 | 3D Free Kick World Cup 18 | Football | WebGL football title | same |
| 10 | 3D Air Hockey | 3D Sports | WebGL sports title | same |
| 11 | 3D Bowling | 3D Sports | WebGL sports title | same |
| 12 | Fun Race 3D | Racing & Obstacle | Listed in Racing category | Confirm actual 3D presentation and embed permission |
| 13 | Neon Rider | Racing | Listed in Racing category | Confirm visual quality and embed permission |
| 14 | Speed Master | Racing | Listed in Racing category | Confirm visual quality and embed permission |
| 15 | Drift Dudes | Racing | Listed in Racing category | Confirm multiplayer capability separately; embed permission |
| 16 | E-Scooter! | Driving & Stunts | Listed in Racing category | Confirm visual quality and embed permission |
| 17 | Highway Rider Extreme | Motorcycle | Listed in Racing category | Confirm visual quality and embed permission |
| 18 | Adventure Drivers | Driving | Listed in Racing and Sports listings | Confirm visual quality and embed permission |
| 19 | Street Ball Star | Basketball | Listed in Sports category | Confirm visual quality and embed permission |
| 20 | Table Tennis World Tour | Table Tennis | Listed in Sports category | Confirm visual quality and embed permission |

## Source links

- Famobi catalog: https://games.famobi.com/
- Famobi publisher help: https://help.famobi.com/
- Famobi support / publisher docs: https://games.famobi.com/help-support
- Famobi terms: https://famobi.com/terms-of-service/?locale=en
- Famobi JSON feed (metadata/thumbnails; not an embed authorization): https://api.famobi.com/feed

## Other publisher tracks

### GameDistribution
- Publisher program and Direct Game Integration: https://gamedistribution.com/publishers/
- Embedded-link workflow: https://gamedistribution.com/publishers/embedded-links/
- Publisher license agreement: https://static.gamedistribution.com/terms/publisher.html
- Their public agreement describes a limited, non-transferable, non-sublicensable publisher license for games on approved Publisher Properties, with in-game ad monetization. Appigo must complete onboarding and accept the applicable agreement before using games.
- Do not scrape or benchmark the partner-only catalog without written permission.

### GamePix
- API documentation: https://games.gamepix.com/gameinfo/
- Terms on the API documentation page say distribution/use requires GamePix consent; paid end-user services require written approval.
- Treat all GamePix records as research-only until consent is received.

## SEO taxonomy proposal

Use category landing pages with unique, useful introductions and curated game lists:

- `/category/billiards-pool/`
- `/category/bus-simulator/`
- `/category/truck-simulator/`
- `/category/car-racing/`
- `/category/motorcycle-games/`
- `/category/3d-sports/`
- `/category/football-games/`
- `/category/multiplayer-games/`

Long-tail keyword ideas (validate with Search Console/keyword data before final targeting):

- play 8 ball billiards online in browser
- free online billiards game with realistic pool table
- 3D bus parking simulator game online
- truck driving games with realistic off-road tracks
- 3D car racing game playable in browser
- online multiplayer pool game in browser
- 3D basketball shooting game online
- play table tennis world tour online

Avoid promising features not verified in the game (realistic physics, live multiplayer, real players, career mode, mobile support, etc.). Each game's page should describe only observed and tested features.

## Appigo integration plan

1. Keep `data/playgama-games.json` as the live source.
2. Add new sources in a separate source-specific file only after approval (for example `data/famobi-approved-games.json`).
3. Normalize approved records into the existing internal game schema without overwriting Playgama records.
4. Deduplicate by canonical source + game ID, not title alone.
5. Generate original per-game SEO copy and category pages; keep thin/duplicate/untested records out of the index.
6. Run iframe smoke tests and build/sitemap checks before merge to `main`.

## Research evidence

- Famobi catalog lists the titles and groups WebGL, Racing, Sports, and Multiplayer: https://games.famobi.com/
- Famobi Help states that iframe usage must be unlocked individually, provides the JSON feed for thumbnails, and describes partner eligibility: https://help.famobi.com/
- Famobi Terms require prior written approval for commercial use: https://famobi.com/terms-of-service/?locale=en
- GameDistribution publisher integration and license: https://gamedistribution.com/publishers/ and https://static.gamedistribution.com/terms/publisher.html
- GamePix API and consent requirement: https://games.gamepix.com/gameinfo/

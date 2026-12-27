# AGENTS.md

## Mission

Build an original top-down 2D action RPG for web browsers. The owner wants a playable vertical slice, not a feature-complete MMORPG. Preserve the existing scaffold and deliver incremental, tested improvements. All IDs, filenames, symbols and engineering documents should be clear and consistent; player-facing UI/dialogue starts in Brazilian Portuguese.

Read these files before changing code:

1. `docs/MVP.md` (authoritative scope and acceptance)
2. `docs/ARCHITECTURE.md`
3. `docs/ART_DIRECTION.md` and every file in `docs/art/`
4. `docs/OVERNIGHT_PLAN.md` and `docs/STATUS.md`
5. Available visual references in `references/` (if empty, use the original art direction)

## Hard boundaries

- Single-player only, no server or remote service required.
- Desktop and **landscape mobile** are equally mandatory. Show a portrait orientation screen on touch devices; never rely on forced orientation support.
- Player class is Adventurer only. Cap at level 10; do not implement profession selection or advanced classes. At level 10 an NPC acknowledges readiness for a profession in a future chapter.
- Target at least approximately four hours of normal play to reach level 10 through tested XP pacing, not a forced wall-clock timer. First quest should be finishable early, not after four hours. Do not equate simulation time with real user playtime; document unverified tuning.
- The only production locations for this MVP are one small town, its nearby forest, and at least two walkable house interiors.
- Required playable loop: talk to NPCs, accept forest quest, travel, fight and defend, fulfill objectives, return, turn in, receive XP/reward, save/reload.
- Do not copy protected artwork, maps, music, characters, dialogue, names, UI, story or distinctive assets from commercial games. References are for general genre, mechanics and art quality only.
- Create original art for this world. No final protagonist, enemy or NPC represented by a rectangle, emoji, text label, icon, or a single unanimated sprite. Geometric terrain and player in the scaffold are technical placeholders to replace.
- No explicit plot spoilers in README, progress report or user-visible status. Use original narrative and let its twists emerge during play.
- Offline-capable after app load for all core gameplay. No dependency on an image-generation service at runtime; bundle generated assets locally.
- Prioritize a complete experience over breadth. No unrelated technology or feature migrations without approval.

## Engineering rules

- Read existing code before refactoring. Extend only as needed. Keep pure TypeScript domain independent of Phaser, React, Zustand, localStorage and DOM.
- Feature/domain code should expose explicit types, ports and use cases rather than global mutable state. Prefer composition; use patterns only where useful (input strategies, persistence repository, state machines).
- Phaser is the visual/game-loop adapter. React renders menus/HUD, not map entities or 60 FPS state. UI dispatches commands; simulations validate rules. Zustand stores UI projections only; never duplicate authoritative HP/XP/inventory.
- Use delta time in movement/combat, capped where necessary. Normalize diagonals. Release held inputs on pointer cancel, orientation change, modal open and focus loss. Pause gameplay while the portrait overlay or a blocking menu is active.
- Keep static definitions separate from mutable runtime data. Use stable IDs for maps, NPCs, enemies, quests, item definitions, spawn sites and save slots. Split item templates from item instances.
- Define boundaries via a small number of exported interfaces. Do not create empty abstract layers or add a dependency for trivial functions.
- Game data and save snapshots must be JSON serializable and versioned. Validate data loaded from files or storage. Implement IndexedDB behind SaveRepository; include explicit schema/version migration strategy and safe recovery for invalid saves.
- Store secrets outside Git; no hardcoded tokens. Do not send project files, credentials or user data to unapproved services. Review new dependency licenses and scripts before adding.
- Use original image files and committed sprite metadata. Track generation method, licenses/permissions and source in asset manifest. Never add generated art without inspecting sheets and animation in motion.
- Use fixed simulation logic or injectable clock/randomness for deterministic unit tests of combat, XP, inventory, and quest state. Add tests for duplicated turn-in, impossible actions and save/load.
- Use responsive layout respecting safe areas; desktop and touch inputs must map to the same commands. Test touch multi-pointer movement + action, cancellation, portrait/landscape changes and HUD overlap at 873×393 and 1280×720.
- Maintain lightweight performance on integrated graphics and low-end phones. Use atlases, bounded active enemies, sprite pooling only if measured, asset preloading, and avoid per-frame React updates or expensive effects.
- Preserve working paths. Run `npm run check` at each checkpoint. Run `npm run test:e2e` with Chromium when available; install Chromium using Playwright if permitted. If a browser cannot run, report that rather than claiming success.
- Keep lockfile in sync; use npm ci for reproducible installs. Do not commit node_modules, dist, trace videos, credentials or temporary generation assets.

## Iteration contract

- Work autonomously until priorities P0–P1 are complete or the allocated run must stop. Do not wait for approval of nonessential aesthetic choices; use the documented defaults and record assumptions.
- Start by validating the scaffold. Implement the first quest end-to-end before optimizing or adding optional systems. See overnight checkpoints.
- Use image tooling available locally for original assets; inspect its capabilities without installing random external scripts or spending money without authorization. If no approved generator is present, build and render original custom pixel art using local scripts with deterministic, editable sources and real directional animation; do not silently substitute static placeholders. Report any fallback.
- After every meaningful checkpoint, update `docs/STATUS.md` with completed work, exact commands/results, known defects, and next task. Keep the project runnable. Make small local Git commits if this directory is a Git repository; never push or open PR without instruction.
- Do not claim assets, features, tests or four-hour balance are done unless verified. A failed gate should trigger a fix or clear limitation, not deletion of tests.

## Definition of done for the overnight MVP

The user can launch it with documented commands, play on keyboard and touch, explore a small town, enter and exit two houses, talk to at least three NPCs, accept a quest, travel to the forest, fight at least two enemy species, block/defend, fulfill the quest, return and get the reward exactly once. Save and reload preserve the state. Character and foes have coherent directional animations, generated original assets and a readable HUD. Keep final handoff concise: launch commands, completed acceptance criteria, screenshots if available, test results and limitations. Do not expose plot surprises.

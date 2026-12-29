# Game content

`world.ts` defines the XP curve, actors, items and enemy stats. It reads orthogonal Tiled data from `public/assets/maps` and validates references during initialization. Change layouts in `scripts/assets/maps.py` and rerun it from the project root. Keep site names stable because quest progress and enemy cooldowns reference them.

Mutable game state lives in the domain and application session. If a data change invalidates existing saves, version the content and provide an explicit migration in `application/save.ts`.

`quests.json` holds the mission chain: each mission unlocks the next one. A goal lists the accepted `sites` (foes or `herb`/`clue` map objects) and how many of them are needed; each site counts once. `quests.ts` validates the file on load. Missions with `"repeat": true` come after the chain. They are offered again after each delivery, may not pay coins and need no `after` line. Saves count paid rounds in `rounds`, next to the last delivered chain mission. Append new chain missions at the end of the chain, before the repeatable ones: saves store the current mission ID, and coins are checked against the rewards of the previous ones, so reordering missions or changing `coins` of a released mission invalidates saves.

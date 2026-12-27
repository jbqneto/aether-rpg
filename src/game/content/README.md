# Game content

`world.ts` defines the XP curve, actors, items and enemy stats. It reads orthogonal Tiled data from `public/assets/maps` and validates references during initialization. Change layouts in `scripts/assets/maps.py` and rerun it from the project root. Keep site names stable because quest progress and enemy cooldowns reference them.

Mutable game state lives in the domain and application session. If a data change invalidates existing saves, version the content and provide an explicit migration in `application/save.ts`.

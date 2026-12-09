# Super Milo World

Run, stomp, and ring the flag. Bump question blocks for coins and a Wonder
Berry, pass the checkpoint, then defeat King Bramble to clear the level.

The game uses Exact Contract for UI and input, Canvas2D for the scene, and a
fixed-step TypeScript simulation. Move with arrows or A/D, jump with Space,
and hold Shift to sprint. On touchscreens, direction and jump can be held
together. A reached checkpoint is remembered on the device.

## Develop and verify

```sh
(cd packages/backend && bun install --frozen-lockfile)
bun run typecheck
bun run lint:convex
bun run test
cd apps/apps
bun exact.mjs forma check .
bun exact.mjs contract build app.contract
bun exact.mjs web-build
bun exact.mjs test web
bun exact.mjs verify web
```

`packages/backend` contains Convex's hosting component, health endpoint, and
the backend-only score and share APIs. Current gameplay is local; it does not
submit runs or create public shares automatically.

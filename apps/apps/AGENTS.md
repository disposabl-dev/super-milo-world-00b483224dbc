# Super Milo World

Use Exact Contract and Canvas2D: layout, menus and input are in
`app.contract`, rendering is in `app.ts`, and the fixed-step simulation is
in `world.ts`. Game logic tests live in `world.test.ts`; the host smoke tests
are `app.test.contract`. Do not edit the generated `app.contract.d.ts` or
`exact.mjs`.

The move-left, move-right, and jump boxes each track their own pointer ID.
Keep them separate, using `touch-action="none"` and releasing matching
contacts on pointerup and pointercancel.

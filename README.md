# Coil-Bank Head Loss Simulator

An interactive 3D simulator for water head loss through a cuboid block penetrated by N U-turn pipes (a "coil bank").

Each pipe enters one face of the block, makes a 180° semicircular bend inside it and exits the same face offset by the bend diameter. The app renders the block and pipes live in WebGL and computes the full head-loss breakdown like straight-run friction, bend loss and entrance/exit loss as you drag any parameter.

See [`pipe_head_loss_reference.pdf`](./pipe_head_loss_reference.pdf) for the source formulas and literature this is built from.

## Running it

This is a static SPA(`index.html`) site. It does need to be served over `http(s)://`, not opened directly via `file://` as the browsers block ES module imports and the import map under the `file://` protocol. Any static file server works:

```bash
python3 -m http.server 4173
# or
npx serve .
```

Then open `http://localhost:4173`

## Notes

- All physics is computed in SI units internally (meters, m³/s, Pa); the UI converts to/from mm and L/min at the boundary.
- Only the parallel-manifold multi-pipe case is modeled (bank head loss = single-pipe head loss, `Q_total = N × Q`), per the reference document.

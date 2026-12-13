# RTX Spark Exploded View

![RTX Spark Exploded View](docs/screenshot-exploded.png)

A dark, interactive exploded view of the NVIDIA RTX Spark (N1X) laptop. It labels the superchip and the unified memory pool, and it compares the laptop's published specs with a GeForce RTX discrete laptop GPU.

## What the app shows

- **Exploded view.** Nine shaded boxes drawn on a canvas with a hand-written Canvas 2D renderer. An explode slider moves the parts apart, drag rotates the view, the scroll wheel zooms, and each box is labelled.
- **Component details.** Click any box, or use the part list, to read its label and description in the detail panel.
- **Unified memory callout.** States that the CPU and GPU share one unified memory pool, lists the memory size, type, bus, and bandwidth, links to the source, and draws a leader line to the memory box.
- **Spec comparison.** A table of the laptop against a selected GeForce GPU, with a dropdown that switches between the RTX 5090 Laptop GPU (default) and the RTX 5070 Ti Laptop GPU.
- **Sources footer.** Every source link with its check date.
- **Fallback.** If the browser cannot draw the canvas, the page shows a message and keeps the part list, the memory values, and the comparison table working.

The viewer is a stylised layout, not to scale. The boxes are procedural shapes, not a teardown or a licensed model.

## Run and test

The app has no dependencies and no install step. Run these commands from this folder (`projects/rtx-spark-exploded-view/`) with pnpm:

```
pnpm start
pnpm test
```

`pnpm start` serves the page on loopback at port 3000 by default. Open http://localhost:3000 in a browser. To use another port, set the `PORT` environment variable before starting.

`pnpm test` runs the node:test suites in `test/` with node:assert. They cover the static server, the spec data validator, the renderer maths, the explode and camera clamps, the inspect panel, the comparison rows, and the UI state storage.

## Data sources

Every figure comes from `public/data/specs.json` and was checked on 10 Dec 2026:

1. NVIDIA RTX Spark specifications: https://www.nvidia.com/en-us/products/rtx-spark/specifications/ (checked 10 Dec 2026)
2. Notebookcheck, RTX Spark N1X: https://www.notebookcheck.net/NVIDIA-RTX-Spark-N1X-6144-Core-Blackwell-GPU-Benchmarks-and-Specs.1428028.0.html (checked 10 Dec 2026)
3. NVIDIA GeForce RTX 50 Series laptops: https://www.nvidia.com/en-us/geforce/laptops/50-series/ (checked 10 Dec 2026)
4. Notebookcheck, GeForce RTX 5090 Laptop GPU: https://www.notebookcheck.net/Nvidia-GeForce-RTX-5090-Laptop-Benchmarks-and-Specs.934947.0.html (checked 10 Dec 2026)

The RTX 5070 Ti Laptop GPU memory bus and memory bandwidth are not yet verified against a separate page. Check them before quoting them. The printed wording on each cited page is not recorded in this build, so capture it from the pages before publishing.

Check the linked sources before quoting these figures.

## Manual check

The automated tests check the logic, not the browser. After a change, run the manual check:

1. Run `pnpm test` and confirm it passes.
2. Run `pnpm start` and open http://localhost:3000.
3. Drag the view to rotate it, and scroll to zoom.
4. Move the explode slider and confirm the parts separate and return.
5. Click the memory box and confirm the detail panel and the highlight update.
6. Switch the GPU in the dropdown and confirm the comparison table updates.

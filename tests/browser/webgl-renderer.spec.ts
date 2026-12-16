/**
 * Chladni WebGL particle renderer in a real browser.
 *
 * tests/memory-leak.test.ts cannot build WebGLParticleRenderer (happy-dom has no WebGL
 * context), so AGENTS.md carves it out there. This spec covers it instead: the Chladni
 * screen starts on the WebGL renderer, animates, and then swaps renderers repeatedly.
 * Each swap disposes the old renderer, so a leaked WebGL renderer shows up as heap growth.
 *
 * Run: FUZZ_PORT=<free port> npx playwright test tests/browser/webgl-renderer.spec.ts
 */

import { expect, type Page, test } from "@playwright/test";

const SWAP_ROUNDS = 10;
const SWAPS_PER_ROUND = 10;
/** Same bound as the template browser soak (SOAK_MAX_GROWTH). */
const MAX_GROWTH_RATIO = 1.75;

test.use({
  launchOptions: {
    args: ["--js-flags=--expose-gc", "--enable-precise-memory-info", "--enable-unsafe-swiftshader"],
  },
});

/** The parts of the Chladni screen view this spec drives (private fields, reached at runtime). */
type ChladniView = {
  visualizationNode: {
    particleRenderer?: { constructor: { name: string } };
    rendererTypeProperty: { value: string };
  };
  model: { timer: { isPlayingProperty: { value: boolean } } };
};
type PageGlobals = { phet?: { joist?: { sim?: { screens: { view?: ChladniView; hasView(): boolean }[] } } } };

function rendererName(page: Page): Promise<string | undefined> {
  return page.evaluate(
    () =>
      (globalThis as PageGlobals).phet?.joist?.sim?.screens[0]?.view?.visualizationNode.particleRenderer?.constructor
        .name,
  );
}

/** Runs `frames` animation frames in the page, so the sim steps and renders. */
function waitFrames(page: Page, frames: number): Promise<void> {
  return page.evaluate(
    (count) =>
      new Promise<void>((resolve) => {
        let remaining = count;
        const tick = (): void => {
          remaining -= 1;
          if (remaining <= 0) {
            resolve();
          } else {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      }),
    frames,
  );
}

/** Swaps canvas → WebGL `swaps` times, ending on WebGL. */
function swapRenderers(page: Page, swaps: number): Promise<void> {
  return page.evaluate((count) => {
    const view = (globalThis as PageGlobals).phet?.joist?.sim?.screens[0]?.view;
    if (!view) {
      throw new Error("Chladni view not found");
    }
    for (let i = 0; i < count; i++) {
      view.visualizationNode.rendererTypeProperty.value = "canvas";
      view.visualizationNode.rendererTypeProperty.value = "webgl";
    }
  }, swaps);
}

function heapAfterGC(page: Page): Promise<number> {
  return page.evaluate(() => {
    (globalThis as unknown as { gc: () => void }).gc();
    return (performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize;
  });
}

test("WebGL renderer animates and survives repeated renderer swaps without heap growth", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));

  // Chladni is the fourth screen; load it alone so screens[0] is its view.
  await page.goto("/?screens=4&rendererType=webgl");
  await page.waitForFunction(
    () => {
      const screen = (globalThis as PageGlobals).phet?.joist?.sim?.screens[0];
      return screen?.hasView() === true && screen.view?.visualizationNode.particleRenderer !== undefined;
    },
    undefined,
    { timeout: 60_000 },
  );
  expect(await rendererName(page)).toBe("WebGLParticleRenderer");

  await page.evaluate(() => {
    const view = (globalThis as PageGlobals).phet?.joist?.sim?.screens[0]?.view;
    if (view) {
      view.model.timer.isPlayingProperty.value = true;
    }
  });
  await waitFrames(page, 120);

  // Warm up once so caches and JIT state settle before the baseline sample.
  await swapRenderers(page, SWAPS_PER_ROUND);
  await waitFrames(page, 30);
  const baseline = await heapAfterGC(page);

  let final = baseline;
  for (let round = 0; round < SWAP_ROUNDS; round++) {
    await swapRenderers(page, SWAPS_PER_ROUND);
    await waitFrames(page, 15);
    final = await heapAfterGC(page);
  }

  expect(await rendererName(page)).toBe("WebGLParticleRenderer");
  expect(final / baseline, `heap ${baseline} → ${final} bytes`).toBeLessThan(MAX_GROWTH_RATIO);
  expect(errors).toEqual([]);
});

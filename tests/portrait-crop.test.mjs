import assert from "node:assert/strict";
import test from "node:test";
import { getAutoCropSettings } from "../lib/portrait-crop.ts";

test("auto-fit centers the face and zooms toward a useful portrait framing", () => {
  const crop = getAutoCropSettings(3000, 2000, 413 / 531, {
    xCenter: 0.5,
    yCenter: 0.42,
    width: 0.14,
    height: 0.16,
  });

  assert.ok(crop.zoom > 100);
  assert.ok(crop.zoom <= 300);
  assert.ok(crop.zoom % 5 === 0);
  assert.ok(crop.focalX >= 0 && crop.focalX <= 100);
  assert.ok(crop.focalY >= 0 && crop.focalY <= 100);
});

test("auto-fit clamps a face near the image edge and rejects invalid geometry", () => {
  const crop = getAutoCropSettings(1000, 1500, 0.6, {
    xCenter: 0.98,
    yCenter: 0.04,
    width: 0.2,
    height: 0.3,
  });

  assert.equal(crop.focalX, 100);
  assert.equal(crop.focalY, 0);
  assert.throws(
    () =>
      getAutoCropSettings(0, 1500, 1, {
        xCenter: 0.5,
        yCenter: 0.5,
        width: 0.2,
        height: 0.3,
      }),
    /valid image size/,
  );
});

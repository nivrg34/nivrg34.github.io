import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const workerSource = await readFile(
  new URL("../public/image-processing.worker.js", import.meta.url),
  "utf8",
);

async function runWorkerRequest(request, bitmapFactory) {
  let onMessage;
  const drawCalls = [];
  const context = {
    fillStyle: "",
    globalCompositeOperation: "source-over",
    fillRect(...args) {
      drawCalls.push({
        kind: "fill",
        operation: this.globalCompositeOperation,
        color: this.fillStyle,
        args,
      });
    },
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    drawImage(bitmap, ...args) {
      drawCalls.push({
        kind: "image",
        operation: this.globalCompositeOperation,
        source: bitmap.label,
        args,
      });
    },
  };

  class FakeOffscreenCanvas {
    constructor(width, height) {
      this.width = width;
      this.height = height;
    }

    getContext() {
      return context;
    }

    async convertToBlob({ type }) {
      return new Blob(["processed"], { type });
    }
  }

  const sandbox = {
    Blob,
    OffscreenCanvas: FakeOffscreenCanvas,
    addEventListener(_type, callback) {
      onMessage = callback;
    },
    createImageBitmap: bitmapFactory,
    postMessage() {},
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(workerSource, sandbox);

  const responsePromise = new Promise((resolve) => {
    sandbox.postMessage = resolve;
  });
  onMessage({ data: { id: 2, ...request } });
  return { result: await responsePromise, drawCalls };
}

test("passport worker applies zoom and rotation while preserving output dimensions", async () => {
  let onMessage;
  const drawCalls = [];
  const transforms = [];

  class FakeOffscreenCanvas {
    constructor(width, height) {
      this.width = width;
      this.height = height;
    }

    getContext() {
      return {
        fillRect() {},
        save() {},
        restore() {},
        translate(...args) {
          transforms.push(["translate", ...args]);
        },
        rotate(...args) {
          transforms.push(["rotate", ...args]);
        },
        drawImage(...args) {
          drawCalls.push(args);
        },
      };
    }

    async convertToBlob({ type }) {
      return new Blob(["processed"], { type });
    }
  }

  const sandbox = {
    Blob,
    OffscreenCanvas: FakeOffscreenCanvas,
    addEventListener(_type, callback) {
      onMessage = callback;
    },
    createImageBitmap: async () => ({
      width: 400,
      height: 800,
      close() {},
    }),
    postMessage() {},
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(workerSource, sandbox);

  const responsePromise = new Promise((resolve) => {
    sandbox.postMessage = resolve;
  });
  onMessage({
    data: {
      id: 1,
      file: new Blob(["source"], { type: "image/jpeg" }),
      operation: "passport",
      format: "image/jpeg",
      quality: 0.85,
      outputWidth: 413,
      outputHeight: 531,
      focalX: 50,
      focalY: 50,
      zoom: 200,
      rotation: 90,
    },
  });

  const result = await responsePromise;
  assert.equal(result.ok, true);
  assert.equal(result.outputWidth, 413);
  assert.equal(result.outputHeight, 531);
  assert.deepEqual(transforms, [
    ["translate", 413, 0],
    ["rotate", Math.PI / 2],
  ]);
  assert.equal(drawCalls.length, 1);
  assert.ok(Math.abs(drawCalls[0][1] - 100) < 0.01);
  assert.ok(Math.abs(drawCalls[0][2] - 322.44) < 0.02);
  assert.ok(Math.abs(drawCalls[0][3] - 200) < 0.01);
  assert.ok(Math.abs(drawCalls[0][4] - 155.56) < 0.02);
  assert.equal(drawCalls[0][7], 531);
  assert.equal(drawCalls[0][8], 413);
});

test("background worker applies the mask before drawing a replacement image", async () => {
  const { result, drawCalls } = await runWorkerRequest(
    {
      file: new Blob(["source"], { type: "image/jpeg" }),
      operation: "background",
      format: "image/png",
      maskBlob: new Blob(["mask"], { type: "image/png" }),
      backgroundBlob: new Blob(["background"], { type: "image/jpeg" }),
      backgroundColor: "transparent",
    },
    async (blob) => {
      const label = await blob.text();
      const dimensions =
        label === "source"
          ? [100, 50]
          : label === "mask"
            ? [50, 25]
            : [100, 100];
      return {
        width: dimensions[0],
        height: dimensions[1],
        label,
        close() {},
      };
    },
  );

  assert.equal(result.ok, true);
  assert.deepEqual(
    drawCalls.map(({ kind, operation, source }) => [kind, operation, source]),
    [
      ["image", "source-over", "source"],
      ["image", "destination-in", "mask"],
      ["image", "destination-over", "background"],
    ],
  );
});

test("background worker fills a solid color behind the masked subject", async () => {
  const { result, drawCalls } = await runWorkerRequest(
    {
      file: new Blob(["source"], { type: "image/jpeg" }),
      operation: "background",
      format: "image/png",
      maskBlob: new Blob(["mask"], { type: "image/png" }),
      backgroundColor: "#00aaff",
    },
    async (blob) => {
      const label = await blob.text();
      return {
        width: 100,
        height: 50,
        label,
        close() {},
      };
    },
  );

  assert.equal(result.ok, true);
  assert.deepEqual(
    drawCalls.map(({ kind, operation, color }) => [kind, operation, color]),
    [
      ["image", "source-over", undefined],
      ["image", "destination-in", undefined],
      ["fill", "destination-over", "#00aaff"],
    ],
  );
});

test("JPEG background removal rejects transparent output without a replacement", async () => {
  const { result } = await runWorkerRequest(
    {
      file: new Blob(["source"], { type: "image/jpeg" }),
      operation: "background",
      format: "image/jpeg",
      maskBlob: new Blob(["mask"], { type: "image/png" }),
      backgroundColor: "transparent",
    },
    async (blob) => ({
      width: 100,
      height: 50,
      label: await blob.text(),
      close() {},
    }),
  );

  assert.equal(result.ok, false);
  assert.match(result.error, /Choose a solid background/);
});

const MAX_SOURCE_PIXELS = 64_000_000;
const MAX_OUTPUT_PIXELS = 64_000_000;
const SUPPORTED_FORMATS = new Set(["image/jpeg", "image/png", "image/webp"]);

globalThis.addEventListener("message", (event) => {
  const request = event.data;
  processImage(request).then(
    (result) => {
      globalThis.postMessage({ id: request.id, ok: true, ...result });
    },
    (error) => {
      globalThis.postMessage({
        id: request.id,
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Image processing failed for an unknown reason.",
      });
    },
  );
});

async function processImage(request) {
  if (!(request.file instanceof Blob) || request.file.size === 0) {
    throw new Error("Choose a non-empty image file.");
  }
  if (!SUPPORTED_FORMATS.has(request.format)) {
    throw new Error("Choose JPEG, PNG, or WebP as the output format.");
  }
  if (!globalThis.createImageBitmap || !globalThis.OffscreenCanvas) {
    throw new Error(
      "This browser does not support image processing in a Web Worker.",
    );
  }

  let bitmap;
  let maskBitmap;
  let backgroundBitmap;
  let canvas;
  try {
    bitmap = await globalThis.createImageBitmap(request.file);
    const sourceWidth = bitmap.width;
    const sourceHeight = bitmap.height;
    if (
      sourceWidth < 1 ||
      sourceHeight < 1 ||
      sourceWidth * sourceHeight > MAX_SOURCE_PIXELS
    ) {
      throw new Error("Images must be no larger than 64 megapixels.");
    }

    if (request.maskBlob !== undefined) {
      if (
        !(request.maskBlob instanceof Blob) ||
        request.maskBlob.size === 0 ||
        !["passport", "background"].includes(request.operation)
      ) {
        throw new Error("The background-removal mask is invalid.");
      }
      maskBitmap = await globalThis.createImageBitmap(request.maskBlob);
    }
    if (request.backgroundBlob !== undefined) {
      if (!(request.backgroundBlob instanceof Blob) || request.backgroundBlob.size === 0) {
        throw new Error("Choose a non-empty background image.");
      }
      backgroundBitmap = await globalThis.createImageBitmap(
        request.backgroundBlob,
      );
      if (
        backgroundBitmap.width < 1 ||
        backgroundBitmap.height < 1 ||
        backgroundBitmap.width * backgroundBitmap.height > MAX_SOURCE_PIXELS
      ) {
        throw new Error("Background images must be no larger than 64 megapixels.");
      }
    }

    let crop = {
      x: 0,
      y: 0,
      width: sourceWidth,
      height: sourceHeight,
    };
    let rotation = 0;
    if (request.operation === "passport") {
      rotation = readRotation(request.rotation);
      const zoom = readZoom(request.zoom) / 100;
      const rotated = rotation === 90 || rotation === 270;
      const cropSourceWidth = rotated ? sourceHeight : sourceWidth;
      const cropSourceHeight = rotated ? sourceWidth : sourceHeight;
      crop = getCropRect(
        cropSourceWidth,
        cropSourceHeight,
        request.outputWidth / request.outputHeight,
        request.focalX / 100,
        request.focalY / 100,
        zoom,
      );
      crop = getSourceCropRect(crop, sourceWidth, sourceHeight, rotation);
    }

    let outputWidth = crop.width;
    let outputHeight = crop.height;
    if (request.operation === "resize") {
      const maxWidth = readPositiveInteger(request.maxWidth, "Maximum width");
      const maxHeight = readPositiveInteger(
        request.maxHeight,
        "Maximum height",
      );
      const scale = Math.min(
        maxWidth / crop.width,
        maxHeight / crop.height,
        1,
      );
      outputWidth = Math.max(1, Math.round(crop.width * scale));
      outputHeight = Math.max(1, Math.round(crop.height * scale));
    } else if (request.operation === "passport") {
      outputWidth = readPositiveInteger(request.outputWidth, "Output width");
      outputHeight = readPositiveInteger(request.outputHeight, "Output height");
    }

    if (outputWidth * outputHeight > MAX_OUTPUT_PIXELS) {
      throw new Error("The requested output is larger than 64 megapixels.");
    }

    canvas = new globalThis.OffscreenCanvas(outputWidth, outputHeight);
    const context = canvas.getContext("2d", {
      alpha: request.format !== "image/jpeg" || Boolean(maskBitmap),
    });
    if (!context) {
      throw new Error("The browser could not create an image processing canvas.");
    }
    if (request.format === "image/jpeg") {
      if (!maskBitmap) {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, outputWidth, outputHeight);
      }
    }

    drawCrop(context, bitmap, crop, outputWidth, outputHeight, rotation);
    if (maskBitmap) {
      const backgroundColor = readBackgroundColor(request.backgroundColor);
      if (
        request.format === "image/jpeg" &&
        backgroundColor === "transparent" &&
        !backgroundBitmap
      ) {
        throw new Error(
          "Choose a solid background or select PNG to keep the background transparent.",
        );
      }

      const maskCrop = {
        x: (crop.x * maskBitmap.width) / sourceWidth,
        y: (crop.y * maskBitmap.height) / sourceHeight,
        width: (crop.width * maskBitmap.width) / sourceWidth,
        height: (crop.height * maskBitmap.height) / sourceHeight,
      };
      context.globalCompositeOperation = "destination-in";
      drawCrop(context, maskBitmap, maskCrop, outputWidth, outputHeight, rotation);
      context.globalCompositeOperation = "destination-over";
      if (backgroundBitmap) {
        drawCoverImage(context, backgroundBitmap, outputWidth, outputHeight);
      }
      if (backgroundColor !== "transparent") {
        context.fillStyle = backgroundColor;
        context.fillRect(0, 0, outputWidth, outputHeight);
      } else if (request.format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, outputWidth, outputHeight);
      }
      context.globalCompositeOperation = "source-over";
    }

    const options = { type: request.format };
    if (request.format !== "image/png") {
      const quality = Number(request.quality);
      if (!Number.isFinite(quality) || quality < 0.1 || quality > 1) {
        throw new Error("Image quality must be between 10% and 100%.");
      }
      options.quality = quality;
    }
    const blob = await canvas.convertToBlob(options);
    if (blob.type !== request.format) {
      throw new Error(
        `This browser cannot encode ${request.format.replace("image/", "").toUpperCase()}.`,
      );
    }

    return {
      blob,
      sourceWidth,
      sourceHeight,
      outputWidth,
      outputHeight,
      outputFormat: blob.type,
    };
  } finally {
    bitmap?.close();
    maskBitmap?.close();
    backgroundBitmap?.close();
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

function drawCrop(context, bitmap, crop, outputWidth, outputHeight, rotation) {
  context.save();
  try {
    if (rotation === 90) {
      context.translate(outputWidth, 0);
      context.rotate(Math.PI / 2);
    } else if (rotation === 180) {
      context.translate(outputWidth, outputHeight);
      context.rotate(Math.PI);
    } else if (rotation === 270) {
      context.translate(0, outputHeight);
      context.rotate(-Math.PI / 2);
    }
    const swapped = rotation === 90 || rotation === 270;
    context.drawImage(
      bitmap,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      swapped ? outputHeight : outputWidth,
      swapped ? outputWidth : outputHeight,
    );
  } finally {
    context.restore();
  }
}

function drawCoverImage(context, bitmap, outputWidth, outputHeight) {
  const scale = Math.max(
    outputWidth / bitmap.width,
    outputHeight / bitmap.height,
  );
  const cropWidth = outputWidth / scale;
  const cropHeight = outputHeight / scale;
  context.drawImage(
    bitmap,
    (bitmap.width - cropWidth) / 2,
    (bitmap.height - cropHeight) / 2,
    cropWidth,
    cropHeight,
    0,
    0,
    outputWidth,
    outputHeight,
  );
}

function readBackgroundColor(value) {
  if (value === undefined || value === null || value === "transparent") {
    return "transparent";
  }
  if (typeof value === "string" && /^#[\da-f]{6}$/i.test(value)) {
    return value;
  }
  throw new Error("Choose a valid background color.");
}

function getCropRect(
  sourceWidth,
  sourceHeight,
  aspectRatio,
  focalX,
  focalY,
  zoom,
) {
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    throw new Error("Choose a valid passport photo size.");
  }
  const widthAtFullHeight = sourceHeight * aspectRatio;
  const baseCropWidth =
    widthAtFullHeight <= sourceWidth ? widthAtFullHeight : sourceWidth;
  const baseCropHeight =
    widthAtFullHeight <= sourceWidth
      ? sourceHeight
      : sourceWidth / aspectRatio;
  const cropWidth = baseCropWidth / zoom;
  const cropHeight = baseCropHeight / zoom;
  const maxX = sourceWidth - cropWidth;
  const maxY = sourceHeight - cropHeight;

  return {
    x: Math.round(maxX * clamp(focalX)),
    y: Math.round(maxY * clamp(focalY)),
    width: cropWidth,
    height: cropHeight,
  };
}

function getSourceCropRect(crop, sourceWidth, sourceHeight, rotation) {
  if (rotation === 90) {
    return {
      x: crop.y,
      y: sourceHeight - crop.x - crop.width,
      width: crop.height,
      height: crop.width,
    };
  }
  if (rotation === 180) {
    return {
      x: sourceWidth - crop.x - crop.width,
      y: sourceHeight - crop.y - crop.height,
      width: crop.width,
      height: crop.height,
    };
  }
  if (rotation === 270) {
    return {
      x: sourceWidth - crop.y - crop.height,
      y: crop.x,
      width: crop.height,
      height: crop.width,
    };
  }
  return crop;
}

function readRotation(value) {
  const rotation = value === undefined ? 0 : Number(value);
  if (![0, 90, 180, 270].includes(rotation)) {
    throw new Error("Choose a rotation of 0, 90, 180, or 270 degrees.");
  }
  return rotation;
}

function readZoom(value) {
  const zoom = value === undefined ? 100 : Number(value);
  if (!Number.isInteger(zoom) || zoom < 100 || zoom > 300) {
    throw new Error("Zoom must be a whole number between 100% and 300%.");
  }
  return zoom;
}

function clamp(value) {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0.5));
}

function readPositiveInteger(value, label) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > 16_000) {
    throw new Error(`${label} must be a whole number between 1 and 16,000.`);
  }
  return number;
}

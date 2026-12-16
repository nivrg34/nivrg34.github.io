import type {
  FaceDetectorResult,
  MPMask,
  WasmFileset,
} from "@mediapipe/tasks-vision";

const VISION_WASM_ASSETS =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
const PERSON_SEGMENTER_MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite";
const MAX_MODEL_IMAGE_EDGE = 1280;
const MAX_SOURCE_PIXELS = 64_000_000;

export type DetectedFace = {
  xCenter: number;
  yCenter: number;
  width: number;
  height: number;
};

export type PortraitAnalysis = {
  sourceWidth: number;
  sourceHeight: number;
  maskBlob: Blob | null;
  maskError: string;
  faces: DetectedFace[];
  faceError: string;
};

type ModelInput = {
  canvas: HTMLCanvasElement;
  sourceWidth: number;
  sourceHeight: number;
};

let visionFilesetPromise: Promise<WasmFileset> | null = null;

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

async function getVisionFileset(): Promise<WasmFileset> {
  if (!visionFilesetPromise) {
    visionFilesetPromise = import("@mediapipe/tasks-vision").then(
      ({ FilesetResolver }) =>
        FilesetResolver.forVisionTasks(VISION_WASM_ASSETS),
    );
  }

  try {
    return await visionFilesetPromise;
  } catch (error) {
    visionFilesetPromise = null;
    throw error;
  }
}

async function createModelInput(file: File): Promise<ModelInput> {
  const bitmap = await createImageBitmap(file);
  const sourceWidth = bitmap.width;
  const sourceHeight = bitmap.height;
  if (
    sourceWidth < 1 ||
    sourceHeight < 1 ||
    sourceWidth * sourceHeight > MAX_SOURCE_PIXELS
  ) {
    bitmap.close();
    throw new Error("Images must be no larger than 64 megapixels.");
  }
  const scale = Math.min(
    1,
    MAX_MODEL_IMAGE_EDGE / Math.max(sourceWidth, sourceHeight),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  canvas.height = Math.max(1, Math.round(sourceHeight * scale));

  try {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("The browser could not prepare the image for analysis.");
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { canvas, sourceWidth, sourceHeight };
  } catch (error) {
    canvas.width = 0;
    canvas.height = 0;
    throw error;
  } finally {
    bitmap.close();
  }
}

async function createAlphaMaskBlob(mask: MPMask): Promise<Blob> {
  const width = mask.width;
  const height = mask.height;
  const probabilities = mask.getAsFloat32Array();
  if (width < 1 || height < 1 || probabilities.length !== width * height) {
    throw new Error("The AI model returned an invalid foreground mask.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The browser could not create the background mask.");
  }

  try {
    const pixels = context.createImageData(width, height);
    for (let pixel = 0; pixel < probabilities.length; pixel += 1) {
      const offset = pixel * 4;
      pixels.data[offset] = 255;
      pixels.data[offset + 1] = 255;
      pixels.data[offset + 2] = 255;
      pixels.data[offset + 3] = Math.round(
        Math.min(1, Math.max(0, probabilities[pixel])) * 255,
      );
    }
    context.putImageData(pixels, 0, 0);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("The browser could not encode the background mask."));
        }
      }, "image/png");
    });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function createForegroundMask(
  vision: WasmFileset,
  image: HTMLCanvasElement,
): Promise<Blob> {
  const { ImageSegmenter } = await import("@mediapipe/tasks-vision");
  const segmenter = await ImageSegmenter.createFromOptions(vision, {
    baseOptions: { modelAssetPath: PERSON_SEGMENTER_MODEL },
    runningMode: "IMAGE",
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });

  try {
    const labels = segmenter.getLabels();
    const labeledPersonIndex = labels.findIndex((label) =>
      label.toLowerCase().includes("person"),
    );
    const result = segmenter.segment(image);
    try {
      const personIndex =
        labeledPersonIndex >= 0
          ? labeledPersonIndex
          : result.confidenceMasks?.length === 1
            ? 0
            : -1;
      if (personIndex < 0) {
        throw new Error(
          "The segmentation model does not provide an identifiable person mask.",
        );
      }
      const personMask = result.confidenceMasks?.[personIndex];
      if (!personMask) {
        throw new Error("The AI model did not return a person mask.");
      }
      return await createAlphaMaskBlob(personMask);
    } finally {
      result.close();
    }
  } finally {
    segmenter.close();
  }
}

async function findFaces(
  vision: WasmFileset,
  image: HTMLCanvasElement,
): Promise<DetectedFace[]> {
  const { FaceDetector } = await import("@mediapipe/tasks-vision");
  const detector = await FaceDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: FACE_MODEL },
    runningMode: "IMAGE",
    minDetectionConfidence: 0.5,
  });

  try {
    const result: FaceDetectorResult = detector.detect(image);
    return result.detections
      .flatMap(({ boundingBox }) => {
        if (!boundingBox) return [];
        return [
          {
            xCenter:
              (boundingBox.originX + boundingBox.width / 2) / image.width,
            yCenter:
              (boundingBox.originY + boundingBox.height / 2) / image.height,
            width: boundingBox.width / image.width,
            height: boundingBox.height / image.height,
          },
        ];
      })
      .filter(
        (face) =>
          Number.isFinite(face.xCenter) &&
          Number.isFinite(face.yCenter) &&
          Number.isFinite(face.width) &&
          Number.isFinite(face.height) &&
          face.width > 0 &&
          face.height > 0,
      )
      .sort((left, right) => right.width * right.height - left.width * left.height);
  } finally {
    detector.close();
  }
}

export async function analyzePortrait(
  file: File,
  detectFaces: boolean,
  metricsConsent: boolean,
): Promise<PortraitAnalysis> {
  if (!metricsConsent) {
    throw new Error("Consent is required before portrait AI can run.");
  }

  const input = await createModelInput(file);

  try {
    const vision = await getVisionFileset();
    const [maskResult] = await Promise.allSettled([
      createForegroundMask(vision, input.canvas),
    ]);
    let facesResult: PromiseSettledResult<DetectedFace[]> = {
      status: "fulfilled",
      value: [],
    };
    if (detectFaces) {
      [facesResult] = await Promise.allSettled([
        findFaces(vision, input.canvas),
      ]);
    }

    return {
      sourceWidth: input.sourceWidth,
      sourceHeight: input.sourceHeight,
      maskBlob: maskResult.status === "fulfilled" ? maskResult.value : null,
      maskError:
        maskResult.status === "rejected"
          ? getErrorMessage(
              maskResult.reason,
              "The background could not be removed.",
            )
          : "",
      faces: facesResult.status === "fulfilled" ? facesResult.value : [],
      faceError:
        facesResult.status === "rejected"
          ? getErrorMessage(
              facesResult.reason,
              "Faces could not be detected in this photo.",
            )
          : "",
    };
  } finally {
    input.canvas.width = 0;
    input.canvas.height = 0;
  }
}

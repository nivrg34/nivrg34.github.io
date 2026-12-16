"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type SetStateAction,
} from "react";
import Image from "next/image";
import {
  CalculatorPanel,
  CalculatorSelect,
} from "@/components/calculator-fields";
import { Button, FileDropBox } from "@/components/tool-controls";
import { ResultCard } from "@/components/result-card";
import { usePersistedInputs } from "@/hooks/use-persisted-inputs";
import { basePath } from "@/lib/site-url";
import {
  getOperationSizeError,
  MAX_OPERATION_SIZE_LABEL,
} from "@/lib/file-limits";

export type ImageToolMode = "compress" | "resize" | "convert" | "passport";
type OutputFormat = "image/jpeg" | "image/png" | "image/webp";
type PassportSize =
  | "nepal-35x45"
  | "35x45"
  | "2x2"
  | "china-33x48"
  | "brazil-50x70";
type Rotation = 0 | 90 | 180 | 270;

type WorkerSuccess = {
  id: number;
  ok: true;
  blob: Blob;
  sourceWidth: number;
  sourceHeight: number;
  outputWidth: number;
  outputHeight: number;
  outputFormat: OutputFormat;
};

type WorkerFailure = {
  id: number;
  ok: false;
  error: string;
};

type WorkerResponse = WorkerSuccess | WorkerFailure;

type ProcessedImage = WorkerSuccess & {
  url: string;
};
type ImageSettings = {
  format: OutputFormat;
  quality: number;
  maxWidth: string;
  maxHeight: string;
  passportSize: PassportSize;
  focalX: number;
  focalY: number;
  zoom?: number;
  rotation?: Rotation;
};

const formatOptions: { value: OutputFormat; label: string }[] = [
  { value: "image/webp", label: "WebP" },
  { value: "image/jpeg", label: "JPEG" },
  { value: "image/png", label: "PNG" },
];

const passportSizes: {
  value: PassportSize;
  label: string;
  width: number;
  height: number;
}[] = [
  {
    value: "nepal-35x45",
    label: "Nepal passport — 35 x 45 mm (413 x 531 px)",
    width: 413,
    height: 531,
  },
  {
    value: "35x45",
    label: "International passport — 35 x 45 mm (413 x 531 px)",
    width: 413,
    height: 531,
  },
  {
    value: "2x2",
    label: "US / Canada passport — 2 x 2 in (600 x 600 px)",
    width: 600,
    height: 600,
  },
  {
    value: "china-33x48",
    label: "China visa — 33 x 48 mm (390 x 567 px)",
    width: 390,
    height: 567,
  },
  {
    value: "brazil-50x70",
    label: "Brazil passport — 50 x 70 mm (591 x 827 px)",
    width: 591,
    height: 827,
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isWorkerResponse(value: unknown): value is WorkerResponse {
  if (
    !value ||
    typeof value !== "object" ||
    !("id" in value) ||
    typeof value.id !== "number"
  ) {
    return false;
  }
  if (!("ok" in value) || typeof value.ok !== "boolean") return false;
  if (value.ok === false) {
    return "error" in value && typeof value.error === "string";
  }
  return (
    "blob" in value &&
    value.blob instanceof Blob &&
    "sourceWidth" in value &&
    typeof value.sourceWidth === "number" &&
    "sourceHeight" in value &&
    typeof value.sourceHeight === "number" &&
    "outputWidth" in value &&
    typeof value.outputWidth === "number" &&
    "outputHeight" in value &&
    typeof value.outputHeight === "number" &&
    "outputFormat" in value &&
    (value.outputFormat === "image/jpeg" ||
      value.outputFormat === "image/png" ||
      value.outputFormat === "image/webp")
  );
}

function outputExtension(format: OutputFormat): string {
  return format === "image/jpeg" ? "jpg" : format.slice("image/".length);
}

function getImageFileError(file: File): string | null {
  if (
    !file.type.startsWith("image/") &&
    !/\.(avif|bmp|gif|jpe?g|png|tiff?|webp)$/i.test(file.name)
  ) {
    return `"${file.name}" is not a supported image file. Choose an image.`;
  }
  return getOperationSizeError([file]);
}

function isOutputFormat(value: unknown): value is OutputFormat {
  return value === "image/jpeg" || value === "image/png" || value === "image/webp";
}

function isPassportSize(value: unknown): value is PassportSize {
  return (
    value === "nepal-35x45" ||
    value === "35x45" ||
    value === "2x2" ||
    value === "china-33x48" ||
    value === "brazil-50x70"
  );
}

function isRotation(value: unknown): value is Rotation {
  return value === 0 || value === 90 || value === 180 || value === 270;
}

function rotatePhoto(rotation: Rotation, direction: "left" | "right"): Rotation {
  if (direction === "right") {
    switch (rotation) {
      case 0:
        return 90;
      case 90:
        return 180;
      case 180:
        return 270;
      case 270:
        return 0;
    }
  }
  switch (rotation) {
    case 0:
      return 270;
    case 90:
      return 0;
    case 180:
      return 90;
    case 270:
      return 180;
  }
}

function isImageSettings(value: unknown): value is ImageSettings {
  return (
    typeof value === "object" &&
    value !== null &&
    "format" in value &&
    isOutputFormat(value.format) &&
    "quality" in value &&
    typeof value.quality === "number" &&
    Number.isInteger(value.quality) &&
    value.quality >= 10 &&
    value.quality <= 100 &&
    "maxWidth" in value &&
    typeof value.maxWidth === "string" &&
    (value.maxWidth === "" || /^\d{1,6}$/.test(value.maxWidth)) &&
    "maxHeight" in value &&
    typeof value.maxHeight === "string" &&
    (value.maxHeight === "" || /^\d{1,6}$/.test(value.maxHeight)) &&
    "passportSize" in value &&
    isPassportSize(value.passportSize) &&
    "focalX" in value &&
    typeof value.focalX === "number" &&
    Number.isFinite(value.focalX) &&
    value.focalX >= 0 &&
    value.focalX <= 100 &&
    "focalY" in value &&
    typeof value.focalY === "number" &&
    Number.isFinite(value.focalY) &&
    value.focalY >= 0 &&
    value.focalY <= 100 &&
    (!("zoom" in value) ||
      (typeof value.zoom === "number" &&
        Number.isInteger(value.zoom) &&
        value.zoom >= 100 &&
        value.zoom <= 300)) &&
    (!("rotation" in value) || isRotation(value.rotation))
  );
}

export function ImageProcessor({ mode }: { mode: ImageToolMode }) {
  const [file, setFile] = useState<File | null>(null);
  const initialSettings = useMemo<ImageSettings>(
    () => ({
      format: mode === "passport" ? "image/jpeg" : "image/webp",
      quality: 85,
      maxWidth: "1600",
      maxHeight: "1600",
      passportSize: "35x45",
      focalX: 50,
      focalY: 50,
      ...(mode === "passport" ? { zoom: 100, rotation: 0 } : {}),
    }),
    [mode],
  );
  const [settings, setSettings] = usePersistedInputs(
    `image-${mode}`,
    initialSettings,
    isImageSettings,
  );
  const {
    format,
    quality,
    maxWidth,
    maxHeight,
    passportSize,
    focalX,
    focalY,
    zoom = 100,
    rotation = 0,
  } = settings;
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [sourcePreviewError, setSourcePreviewError] = useState(false);
  const [processed, setProcessed] = useState<ProcessedImage | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const [status, setStatus] = useState("");
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const processedUrlRef = useRef<string | null>(null);
  const sourcePreviewUrlRef = useRef<string | null>(null);
  const previewTimerRef = useRef<number | null>(null);
  const previewImageRef = useRef<() => void>(() => {});

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      if (processedUrlRef.current) {
        URL.revokeObjectURL(processedUrlRef.current);
      }
      if (sourcePreviewUrlRef.current) {
        URL.revokeObjectURL(sourcePreviewUrlRef.current);
      }
    },
    [],
  );

  function clearProcessed() {
    if (processedUrlRef.current) {
      URL.revokeObjectURL(processedUrlRef.current);
      processedUrlRef.current = null;
    }
    setProcessed(null);
  }

  function clearSourcePreview() {
    if (sourcePreviewUrlRef.current) {
      URL.revokeObjectURL(sourcePreviewUrlRef.current);
      sourcePreviewUrlRef.current = null;
    }
    setSourcePreviewUrl(null);
  }

  function selectFile(nextFile: File) {
    requestIdRef.current += 1;
    workerRef.current?.terminate();
    workerRef.current = null;
    clearProcessed();
    clearSourcePreview();
    setFile(nextFile);
    const validationError = getImageFileError(nextFile);
    setSelectionError(validationError ?? "");
    setSourcePreviewError(false);
    if (!validationError) {
      const url = URL.createObjectURL(nextFile);
      sourcePreviewUrlRef.current = url;
      setSourcePreviewUrl(url);
    }
    setIsProcessing(false);
    setError(validationError ?? "");
    setStatus("");
  }

  function updateSettings(update: SetStateAction<ImageSettings>) {
    requestIdRef.current += 1;
    workerRef.current?.terminate();
    workerRef.current = null;
    setSettings(update);
    clearProcessed();
    setIsProcessing(false);
    setError(selectionError);
    setStatus(
      file && !selectionError
        ? "Preview will update automatically as you adjust settings."
        : "",
    );
  }

  function handleWorkerMessage(event: MessageEvent<unknown>) {
    if (!isWorkerResponse(event.data)) {
      setIsProcessing(false);
      setStatus("");
      setError("The image worker returned an invalid response.");
      return;
    }
    if (event.data.id !== requestIdRef.current) return;

    setIsProcessing(false);
    if (!event.data.ok) {
      setStatus("");
      setError(event.data.error);
      return;
    }

    clearProcessed();
    const url = URL.createObjectURL(event.data.blob);
    processedUrlRef.current = url;
    setProcessed({ ...event.data, url });
    setError("");
    setStatus("Preview updated. Review the result and download it when ready.");
  }

  function getWorker(): Worker {
    if (workerRef.current) return workerRef.current;
    const worker = new Worker(`${basePath}/image-processing.worker.js`);
    worker.onmessage = handleWorkerMessage;
    worker.onerror = (event) => {
      event.preventDefault();
      setIsProcessing(false);
      setStatus("");
      setError(
        event.message
          ? `Image worker failed: ${event.message}`
          : "Image worker failed. Try another image or browser.",
      );
      worker.terminate();
      workerRef.current = null;
    };
    worker.onmessageerror = () => {
      setIsProcessing(false);
      setStatus("");
      setError("The image worker could not read its response.");
      worker.terminate();
      workerRef.current = null;
    };
    workerRef.current = worker;
    return worker;
  }

  function processImage() {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    if (!file || selectionError) {
      setError(selectionError || "Choose an image before processing.");
      return;
    }
    const id = requestIdRef.current + 1;
    requestIdRef.current = id;
    clearProcessed();
    setIsProcessing(true);
    setError("");
    setStatus("Updating preview in your browser...");

    const passportPreset = passportSizes.find(
      (preset) => preset.value === passportSize,
    );
    try {
      getWorker().postMessage({
        id,
        file,
        operation: mode,
        format,
        quality: quality / 100,
        maxWidth: Number(maxWidth),
        maxHeight: Number(maxHeight),
        outputWidth: passportPreset?.width,
        outputHeight: passportPreset?.height,
        focalX,
        focalY,
        zoom,
        rotation,
      });
    } catch (caught) {
      setIsProcessing(false);
      setStatus("");
      setError(
        caught instanceof Error
          ? `Could not start image processing: ${caught.message}`
          : "Could not start image processing.",
      );
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    processImage();
  }

  useEffect(() => {
    previewImageRef.current = processImage;
  });

  useEffect(() => {
    if (!file || selectionError) return;

    const timer = window.setTimeout(() => {
      previewTimerRef.current = null;
      previewImageRef.current();
    }, 180);
    previewTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (previewTimerRef.current === timer) previewTimerRef.current = null;
    };
  }, [file, mode, selectionError, settings]);

  function cancelProcessing() {
    requestIdRef.current += 1;
    workerRef.current?.terminate();
    workerRef.current = null;
    setIsProcessing(false);
    setStatus("Processing cancelled. Your original image is unchanged.");
  }

  const pageTitle =
    mode === "compress"
      ? "Compress image"
      : mode === "resize"
        ? "Resize image"
        : mode === "convert"
          ? "Convert image format"
          : "Passport-size crop";
  const selectedPassportSize = passportSizes.find(
    (preset) => preset.value === passportSize,
  );
  const liveCropSize = selectedPassportSize ?? passportSizes[0];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <CalculatorPanel>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <h2 className="font-semibold text-slate-950">Choose an image</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Files stay on this device and are processed in your browser.
              Maximum file size: {MAX_OPERATION_SIZE_LABEL}; images over 64
              megapixels are rejected to protect browser memory. The preview
              updates automatically after upload and as you change settings.
            </p>
          </div>
          <FileDropBox
            accept="image/*"
            description={`JPEG, PNG, WebP, or another browser-supported image · up to ${MAX_OPERATION_SIZE_LABEL}`}
            onFileSelect={selectFile}
          />
          {file ? (
            <p className="truncate text-sm text-slate-600">
              Selected: <span className="font-medium">{file.name}</span> (
              {formatFileSize(file.size)})
            </p>
          ) : null}

          {mode === "resize" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Maximum width (px)
                <input
                  className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  max={16000}
                  min={1}
                  onChange={(event) => {
                    const maxWidth = event.currentTarget.value;
                    updateSettings((current) => ({ ...current, maxWidth }));
                  }}
                  required
                  type="number"
                  value={maxWidth}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Maximum height (px)
                <input
                  className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  max={16000}
                  min={1}
                  onChange={(event) => {
                    const maxHeight = event.currentTarget.value;
                    updateSettings((current) => ({ ...current, maxHeight }));
                  }}
                  required
                  type="number"
                  value={maxHeight}
                />
              </label>
            </div>
          ) : null}

          {mode === "passport" ? (
            <div className="space-y-4">
              <CalculatorSelect
                id="passport-size"
                label="Photo size"
                onChange={(passportSize) =>
                  updateSettings((current) => ({ ...current, passportSize }))
                }
                options={passportSizes}
                value={passportSize}
              />
              <p className="text-sm leading-6 text-slate-500">
                Drag the crop sliders, zoom, and rotate to frame the photo.
                Pixel sizes assume 300 pixels per inch for printing. Face
                detection is not performed; check the issuing authority&apos;s
                photo rules.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() =>
                    updateSettings((current) => ({
                      ...current,
                      rotation: rotatePhoto(current.rotation ?? 0, "left"),
                    }))
                  }
                  variant="secondary"
                >
                  Rotate left
                </Button>
                <Button
                  onClick={() =>
                    updateSettings((current) => ({
                      ...current,
                      rotation: rotatePhoto(current.rotation ?? 0, "right"),
                    }))
                  }
                  variant="secondary"
                >
                  Rotate right
                </Button>
                <Button
                  onClick={() =>
                    updateSettings((current) => ({
                      ...current,
                      focalX: 50,
                      focalY: 50,
                      zoom: 100,
                      rotation: 0,
                    }))
                  }
                  variant="secondary"
                >
                  Reset crop
                </Button>
              </div>
              <label className="block text-sm font-medium text-slate-700">
                Horizontal crop position: {focalX}%
                <input
                  className="mt-2 block w-full accent-indigo-600"
                  max={100}
                  min={0}
                  onChange={(event) => {
                    const focalX = Number(event.currentTarget.value);
                    updateSettings((current) => ({ ...current, focalX }));
                  }}
                  type="range"
                  value={focalX}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Vertical crop position: {focalY}%
                <input
                  className="mt-2 block w-full accent-indigo-600"
                  max={100}
                  min={0}
                  onChange={(event) => {
                    const focalY = Number(event.currentTarget.value);
                    updateSettings((current) => ({ ...current, focalY }));
                  }}
                  type="range"
                  value={focalY}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Zoom: {zoom}%
                <input
                  className="mt-2 block w-full accent-indigo-600"
                  max={300}
                  min={100}
                  onChange={(event) => {
                    const zoom = Number(event.currentTarget.value);
                    updateSettings((current) => ({ ...current, zoom }));
                  }}
                  step={5}
                  type="range"
                  value={zoom}
                />
              </label>
              <p className="text-sm text-slate-500">
                Rotation: {rotation}°
              </p>
            </div>
          ) : null}

          {mode !== "passport" ? (
            <CalculatorSelect
              id="image-format"
              label="Output format"
              onChange={(format) =>
                updateSettings((current) => ({ ...current, format }))
              }
              options={
                mode === "compress"
                  ? formatOptions.filter((option) => option.value !== "image/png")
                  : formatOptions
              }
              value={format}
            />
          ) : null}

          {format !== "image/png" ? (
            <label className="block text-sm font-medium text-slate-700">
              Quality: {quality}%
              <input
                className="mt-2 block w-full accent-indigo-600"
                max={100}
                min={10}
                onChange={(event) => {
                  const quality = Number(event.currentTarget.value);
                  updateSettings((current) => ({ ...current, quality }));
                }}
                type="range"
                value={quality}
              />
            </label>
          ) : null}

          {error ? (
            <p aria-live="polite" className="text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}
          {status ? (
            <p aria-live="polite" className="text-sm text-slate-600">
              {status}
            </p>
          ) : null}
          {isProcessing ? (
            <div className="space-y-2">
              <progress
                aria-label="Image processing progress"
                className="h-2 w-full accent-indigo-600"
              />
              <Button onClick={cancelProcessing} variant="secondary">
                Cancel
              </Button>
            </div>
          ) : null}
          <Button disabled={!file || Boolean(selectionError) || isProcessing} type="submit">
            {isProcessing ? "Updating preview..." : "Preview changes now"}
          </Button>
        </form>
      </CalculatorPanel>

      <ResultCard
        copyText={
          processed && file
            ? [
                `${pageTitle} result: ${processed.outputWidth} x ${processed.outputHeight} px`,
                `Original size: ${formatFileSize(file.size)}`,
                `Processed size: ${formatFileSize(processed.blob.size)}`,
              ].join("\n")
            : undefined
        }
        description={
          processed
            ? `${processed.outputWidth} x ${processed.outputHeight} px, ${processed.outputFormat.replace("image/", "").toUpperCase()}`
            : "Review the original and your updated preview before downloading."
        }
        emptyState={
          mode === "passport" && selectedPassportSize
            ? `Output size: ${selectedPassportSize.width} x ${selectedPassportSize.height} pixels. Upload a photo to see the crop preview.`
            : "Upload an image to preview it here."
        }
        title={processed ? "Image preview" : file ? "Preview your image" : "Your result"}
      >
        {file ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <figure>
                <figcaption className="mb-2 text-sm font-semibold text-slate-800">
                  Original
                </figcaption>
                <div className="relative h-72 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {sourcePreviewUrl && !sourcePreviewError ? (
                    <Image
                      alt={`Original preview of ${file.name}`}
                      className="object-contain"
                      fill
                      onError={() => {
                        if (sourcePreviewUrlRef.current === sourcePreviewUrl) {
                          setSourcePreviewError(true);
                        }
                      }}
                      sizes="(max-width: 640px) 100vw, 40vw"
                      src={sourcePreviewUrl}
                      unoptimized
                    />
                  ) : (
                    <p className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-500">
                      This image could not be previewed in your browser.
                    </p>
                  )}
                </div>
              </figure>
              {processed ? (
                <figure>
                  <figcaption className="mb-2 text-sm font-semibold text-slate-800">
                    Preview
                  </figcaption>
                  <div className="relative h-72 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    <Image
                      alt={`${pageTitle} preview`}
                      className="object-contain"
                      fill
                      sizes="(max-width: 640px) 100vw, 40vw"
                      src={processed.url}
                      unoptimized
                    />
                  </div>
                </figure>
              ) : mode === "passport" &&
                sourcePreviewUrl &&
                !sourcePreviewError &&
                rotation === 0 ? (
                <figure>
                  <figcaption className="mb-2 text-sm font-semibold text-slate-800">
                    Live crop
                  </figcaption>
                  <div
                    className="relative mx-auto h-72 max-w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                    style={{
                      width: `min(100%, ${Math.round((288 * liveCropSize.width) / liveCropSize.height)}px)`,
                    }}
                  >
                    <Image
                      alt="Live passport crop preview"
                      className="object-cover"
                      fill
                      sizes="(max-width: 640px) 100vw, 40vw"
                      src={sourcePreviewUrl}
                      style={{
                        objectPosition: `${focalX}% ${focalY}%`,
                        transform: `scale(${zoom / 100})`,
                      }}
                      unoptimized
                    />
                  </div>
                </figure>
              ) : (
                <div className="flex min-h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm leading-6 text-slate-500">
                  The preview will update automatically after you change settings.
                </div>
              )}
            </div>
            {processed ? (
              <>
                <dl className="divide-y divide-slate-100 rounded-xl border border-slate-100 px-4">
                  <div className="flex justify-between gap-4 py-3 text-sm">
                    <dt className="text-slate-500">Before</dt>
                    <dd className="font-medium text-slate-800">
                      {formatFileSize(file.size)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3 text-sm">
                    <dt className="text-slate-500">After</dt>
                    <dd className="font-medium text-slate-800">
                      {formatFileSize(processed.blob.size)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3 text-sm">
                    <dt className="text-slate-500">Dimensions</dt>
                    <dd className="font-medium text-slate-800">
                      {processed.sourceWidth} x {processed.sourceHeight} to{" "}
                      {processed.outputWidth} x {processed.outputHeight} px
                    </dd>
                  </div>
                </dl>
                <a
                  className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  download={`${file.name.replace(/\.[^.]+$/, "")}.${outputExtension(processed.outputFormat)}`}
                  href={processed.url}
                >
                  Download {outputExtension(processed.outputFormat).toUpperCase()}
                </a>
              </>
            ) : null}
          </div>
        ) : null}
      </ResultCard>
    </div>
  );
}

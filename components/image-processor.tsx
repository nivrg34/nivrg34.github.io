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
import { analyzePortrait, type DetectedFace } from "@/lib/portrait-ai";
import { getAutoCropSettings } from "@/lib/portrait-crop";

export type ImageToolMode =
  | "compress"
  | "resize"
  | "convert"
  | "passport"
  | "background";
type OutputFormat = "image/jpeg" | "image/png" | "image/webp";
type BackgroundChoice =
  | "transparent"
  | "white"
  | "light-gray"
  | "blue"
  | "custom-color"
  | "image";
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

function isBackgroundChoice(value: string): value is BackgroundChoice {
  return (
    value === "transparent" ||
    value === "white" ||
    value === "light-gray" ||
    value === "blue" ||
    value === "custom-color" ||
    value === "image"
  );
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
  const usesBackgroundRemoval = mode === "passport" || mode === "background";
  const [file, setFile] = useState<File | null>(null);
  const initialSettings = useMemo<ImageSettings>(
    () => ({
      format:
        mode === "passport"
          ? "image/jpeg"
          : mode === "background"
            ? "image/png"
            : "image/webp",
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
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [metricsConsent, setMetricsConsent] = useState(false);
  const [maskBlob, setMaskBlob] = useState<Blob | null>(null);
  const [detectedFaces, setDetectedFaces] = useState<DetectedFace[]>([]);
  const [selectedFaceIndex, setSelectedFaceIndex] = useState(0);
  const [sourceDimensions, setSourceDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [analysisNotice, setAnalysisNotice] = useState("");
  const [error, setError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const [status, setStatus] = useState("");
  const [backgroundChoice, setBackgroundChoice] = useState<BackgroundChoice>(
    mode === "background" ? "transparent" : "white",
  );
  const [customBackgroundColor, setCustomBackgroundColor] = useState("#ffffff");
  const [backgroundFile, setBackgroundFile] = useState<File | null>(null);
  const [backgroundFileError, setBackgroundFileError] = useState("");
  const [backgroundPreviewUrl, setBackgroundPreviewUrl] = useState<
    string | null
  >(null);
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const analysisIdRef = useRef(0);
  const processedUrlRef = useRef<string | null>(null);
  const sourcePreviewUrlRef = useRef<string | null>(null);
  const backgroundPreviewUrlRef = useRef<string | null>(null);
  const previewTimerRef = useRef<number | null>(null);
  const previewImageRef = useRef<() => void>(() => {});

  useEffect(
    () => () => {
      analysisIdRef.current += 1;
      workerRef.current?.terminate();
      if (processedUrlRef.current) {
        URL.revokeObjectURL(processedUrlRef.current);
      }
      if (sourcePreviewUrlRef.current) {
        URL.revokeObjectURL(sourcePreviewUrlRef.current);
      }
      if (backgroundPreviewUrlRef.current) {
        URL.revokeObjectURL(backgroundPreviewUrlRef.current);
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

  function selectBackgroundFile(nextFile: File | null) {
    if (backgroundPreviewUrlRef.current) {
      URL.revokeObjectURL(backgroundPreviewUrlRef.current);
      backgroundPreviewUrlRef.current = null;
    }
    if (nextFile) {
      const url = URL.createObjectURL(nextFile);
      backgroundPreviewUrlRef.current = url;
      setBackgroundPreviewUrl(url);
    } else {
      setBackgroundPreviewUrl(null);
    }
    setBackgroundFile(nextFile);
    setBackgroundFileError(
      nextFile ? (getImageFileError(nextFile) ?? "") : "",
    );
    clearProcessed();
    setError("");
  }

  async function analyzeSelectedFile(
    target: File,
    consentGiven = metricsConsent,
  ) {
    if (!consentGiven) {
      setStatus("Consent is required before portrait AI can run.");
      return;
    }

    const analysisId = ++analysisIdRef.current;
    setIsAnalyzing(true);
    setMaskBlob(null);
    setDetectedFaces([]);
    setSelectedFaceIndex(0);
    setSourceDimensions(null);
    setAnalysisError("");
    setAnalysisNotice("");
    setError("");
    setStatus(
      "Loading the AI models and analyzing this image on your device. The first run may take a little longer.",
    );

    try {
      const analysis = await analyzePortrait(
        target,
        mode === "passport",
        consentGiven,
      );
      if (analysisId !== analysisIdRef.current) return;

      setMaskBlob(analysis.maskBlob);
      setDetectedFaces(analysis.faces);
      setSourceDimensions({
        width: analysis.sourceWidth,
        height: analysis.sourceHeight,
      });

      if (mode === "passport" && analysis.faces.length > 0) {
        const preset =
          passportSizes.find((entry) => entry.value === settings.passportSize) ??
          passportSizes[1];
        const autoCrop = getAutoCropSettings(
          analysis.sourceWidth,
          analysis.sourceHeight,
          preset.width / preset.height,
          analysis.faces[0],
        );
        setSettings((current) => ({
          ...current,
          ...autoCrop,
          rotation: 0,
        }));
      }

      setAnalysisError(
        analysis.maskError
          ? `Background removal failed: ${analysis.maskError}`
          : "",
      );
      setAnalysisNotice("");
      if (mode === "passport") {
        if (analysis.faceError) {
          setAnalysisNotice(`Face detection failed: ${analysis.faceError}`);
        } else if (analysis.faces.length === 0) {
          setAnalysisNotice("No face detected; adjust the crop manually.");
        } else {
          setAnalysisNotice(
            `${analysis.faces.length} face${analysis.faces.length === 1 ? "" : "s"} found. The largest face is selected for auto-fit.`,
          );
        }
      }
      setStatus(analysis.maskBlob ? "Background mask ready." : "");
    } catch (caught) {
      if (analysisId !== analysisIdRef.current) return;
      setAnalysisError(
        caught instanceof Error
          ? `Image analysis failed: ${caught.message}`
          : "Image analysis failed for an unknown reason.",
      );
      setStatus("");
    } finally {
      if (analysisId === analysisIdRef.current) setIsAnalyzing(false);
    }
  }

  function updateMetricsConsent(consented: boolean) {
    setMetricsConsent(consented);
    if (consented) {
      if (file && !selectionError && usesBackgroundRemoval) {
        void analyzeSelectedFile(file, true);
      }
      return;
    }

    analysisIdRef.current += 1;
    requestIdRef.current += 1;
    workerRef.current?.terminate();
    workerRef.current = null;
    clearProcessed();
    setMaskBlob(null);
    setDetectedFaces([]);
    setSourceDimensions(null);
    setIsAnalyzing(false);
    setIsProcessing(false);
    setAnalysisError("");
    setAnalysisNotice("");
    setError("");
    setStatus("Portrait AI is off. Your selected image has not been analyzed.");
  }

  function selectFile(nextFile: File) {
    requestIdRef.current += 1;
    analysisIdRef.current += 1;
    workerRef.current?.terminate();
    workerRef.current = null;
    clearProcessed();
    clearSourcePreview();
    setMaskBlob(null);
    setDetectedFaces([]);
    setSourceDimensions(null);
    setIsAnalyzing(false);
    setAnalysisError("");
    setAnalysisNotice("");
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
    if (!validationError && usesBackgroundRemoval) {
      if (metricsConsent) {
        void analyzeSelectedFile(nextFile);
      } else {
        setStatus("Give consent below to run portrait AI on this image.");
      }
    }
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
    if (usesBackgroundRemoval && !metricsConsent) {
      setError("Give consent below before running portrait AI.");
      return;
    }
    if (usesBackgroundRemoval && !maskBlob) {
      setError(
        analysisError ||
          "Background analysis is not ready. Wait for it to finish or choose another image.",
      );
      return;
    }
    if (usesBackgroundRemoval && backgroundChoice === "image") {
      if (!backgroundFile) {
        setError("Choose a background image before processing.");
        return;
      }
      if (backgroundFileError) {
        setError(backgroundFileError);
        return;
      }
    }
    if (
      usesBackgroundRemoval &&
      format === "image/jpeg" &&
      backgroundChoice === "transparent"
    ) {
      setError(
        "Choose a solid background or select PNG to keep the background transparent.",
      );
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
    const backgroundColor =
      backgroundChoice === "white"
        ? "#ffffff"
        : backgroundChoice === "light-gray"
          ? "#e5e7eb"
          : backgroundChoice === "blue"
            ? "#9cc9ff"
            : backgroundChoice === "custom-color"
              ? customBackgroundColor
              : "transparent";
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
        ...(usesBackgroundRemoval && maskBlob ? { maskBlob } : {}),
        ...(usesBackgroundRemoval
          ? {
              backgroundColor,
              ...(backgroundChoice === "image" && backgroundFile
                ? { backgroundBlob: backgroundFile }
                : {}),
            }
          : {}),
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
    if (
      !file ||
      selectionError ||
      isAnalyzing ||
      (usesBackgroundRemoval && !metricsConsent) ||
      (usesBackgroundRemoval && !maskBlob) ||
      (usesBackgroundRemoval &&
        backgroundChoice === "image" &&
        (!backgroundFile || Boolean(backgroundFileError))) ||
      (usesBackgroundRemoval &&
        format === "image/jpeg" &&
        backgroundChoice === "transparent")
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      previewTimerRef.current = null;
      previewImageRef.current();
    }, 180);
    previewTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (previewTimerRef.current === timer) previewTimerRef.current = null;
    };
  }, [
    backgroundChoice,
    backgroundFile,
    backgroundFileError,
    customBackgroundColor,
    file,
    format,
    isAnalyzing,
    metricsConsent,
    maskBlob,
    mode,
    selectionError,
    settings,
    usesBackgroundRemoval,
  ]);

  function choosePassportSize(nextSize: PassportSize) {
    const preset = passportSizes.find((entry) => entry.value === nextSize);
    const face = detectedFaces[selectedFaceIndex];
    if (!preset || !face || !sourceDimensions) {
      updateSettings((current) => ({ ...current, passportSize: nextSize }));
      return;
    }

    const autoCrop = getAutoCropSettings(
      sourceDimensions.width,
      sourceDimensions.height,
      preset.width / preset.height,
      face,
    );
    updateSettings((current) => ({
      ...current,
      passportSize: nextSize,
      ...autoCrop,
      rotation: 0,
    }));
  }

  function chooseDetectedFace(index: number) {
    const face = detectedFaces[index];
    const preset = passportSizes.find(
      (entry) => entry.value === passportSize,
    );
    if (!face || !preset || !sourceDimensions) return;

    const autoCrop = getAutoCropSettings(
      sourceDimensions.width,
      sourceDimensions.height,
      preset.width / preset.height,
      face,
    );
    setSelectedFaceIndex(index);
    setAnalysisNotice(
      `Face ${index + 1} selected for auto-fit. Adjust the crop manually if needed.`,
    );
    updateSettings((current) => ({
      ...current,
      ...autoCrop,
      rotation: 0,
    }));
  }

  function rerunPortraitAnalysis() {
    if (!file || !metricsConsent) return;
    requestIdRef.current += 1;
    workerRef.current?.terminate();
    workerRef.current = null;
    clearProcessed();
    setIsProcessing(false);
    void analyzeSelectedFile(file);
  }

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
          : mode === "background"
            ? "Remove image background"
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
              Portrait analysis downloads its model files when needed, but your
              selected images stay on this device.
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

          {usesBackgroundRemoval ? (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <label className="flex items-start gap-3 text-sm font-medium leading-6 text-slate-800">
                <input
                  checked={metricsConsent}
                  className="mt-1 accent-indigo-600"
                  onChange={(event) =>
                    updateMetricsConsent(event.currentTarget.checked)
                  }
                  type="checkbox"
                />
                <span>
                  I consent to MediaPipe sending Google usage and performance
                  metrics when portrait AI runs.
                </span>
              </label>
              <p className="text-sm leading-6 text-slate-600">
                Your photo is analyzed on this device and is not sent to Google.
                Without consent, face detection and background removal stay
                off.{" "}
                <a
                  className="font-medium text-indigo-700 underline"
                  href="https://policies.google.com/privacy"
                  rel="noreferrer"
                  target="_blank"
                >
                  Google Privacy Policy
                </a>
              </p>
            </div>
          ) : null}

          {usesBackgroundRemoval && isAnalyzing ? (
            <div className="space-y-2" aria-live="polite">
              <p className="text-sm text-slate-600">
                Finding the subject and preparing the background mask locally.
                The first run may take a little longer while model files load.
              </p>
              <progress
                aria-label="Portrait analysis progress"
                className="h-2 w-full accent-indigo-600"
              />
            </div>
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
                onChange={choosePassportSize}
                options={passportSizes}
                value={passportSize}
              />
              <p className="text-sm leading-6 text-slate-500">
                Face detection selects the largest detected face by default;
                choose another face if needed. Adjust the crop, zoom, and
                rotation manually. Pixel sizes assume 300 pixels per inch for
                printing. Confirm requirements with the issuing authority.
              </p>
              {detectedFaces.length > 0 ? (
                <CalculatorSelect
                  id="passport-face"
                  label="Face to fit"
                  onChange={(value) => chooseDetectedFace(Number(value))}
                  options={detectedFaces.map((face, index) => ({
                    value: String(index),
                    label: `Face ${index + 1}${index === 0 ? " (largest)" : ""}`,
                  }))}
                  value={String(selectedFaceIndex)}
                />
              ) : null}
              <Button
                disabled={!file || isAnalyzing || !metricsConsent}
                onClick={rerunPortraitAnalysis}
                variant="secondary"
              >
                {isAnalyzing ? "Analyzing..." : "Find faces and auto-fit again"}
              </Button>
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

          {usesBackgroundRemoval ? (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">
              {mode === "background" ? (
                <Button
                  disabled={!file || isAnalyzing}
                  onClick={rerunPortraitAnalysis}
                  variant="secondary"
                >
                  {isAnalyzing ? "Analyzing..." : "Retry background analysis"}
                </Button>
              ) : null}
              <label className="block text-sm font-medium text-slate-700">
                Replacement background
                <select
                  className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    if (isBackgroundChoice(value)) setBackgroundChoice(value);
                    clearProcessed();
                    setError("");
                  }}
                  value={backgroundChoice}
                >
                  <option value="transparent">Transparent</option>
                  <option value="white">White</option>
                  <option value="light-gray">Light gray</option>
                  <option value="blue">Light blue</option>
                  <option value="custom-color">Choose a color</option>
                  <option value="image">Use my background image</option>
                </select>
              </label>
              {backgroundChoice === "custom-color" ? (
                <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                  Background color
                  <input
                    aria-label="Custom background color"
                    className="h-10 w-14 rounded border border-slate-300"
                    onChange={(event) =>
                      setCustomBackgroundColor(event.currentTarget.value)
                    }
                    type="color"
                    value={customBackgroundColor}
                  />
                </label>
              ) : null}
              {backgroundChoice === "image" ? (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Choose a background image
                    <input
                      accept="image/*"
                      className="mt-2 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                      onChange={(event) => {
                        const nextFile = event.currentTarget.files?.[0] ?? null;
                        selectBackgroundFile(nextFile);
                      }}
                      type="file"
                    />
                  </label>
                  {backgroundFile ? (
                    <p className="truncate text-sm text-slate-600">
                      Background: {backgroundFile.name}
                    </p>
                  ) : (
                    <p className="text-sm text-slate-500">
                      Choose a photo to use behind the detected subject.
                    </p>
                  )}
                  {backgroundFileError ? (
                    <p className="text-sm text-red-700" role="alert">
                      {backgroundFileError}
                    </p>
                  ) : null}
                  {backgroundPreviewUrl && !backgroundFileError ? (
                    <Image
                      alt="Selected replacement background"
                      className="max-h-40 w-full rounded-lg border border-slate-200 object-contain"
                      height={160}
                      src={backgroundPreviewUrl}
                      unoptimized
                      width={320}
                    />
                  ) : null}
                </div>
              ) : null}
              <p className="text-sm leading-6 text-slate-500">
                Subject detection runs in your browser. Download as PNG to
                preserve a transparent background; JPEG requires a solid or
                image background. The model works best on clear photos of
                people; review the edges before downloading.
              </p>
              {format === "image/jpeg" &&
              backgroundChoice === "transparent" ? (
                <p className="text-sm text-amber-800" role="status">
                  Select PNG to keep transparency or choose a replacement
                  background for JPEG.
                </p>
              ) : null}
            </div>
          ) : null}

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

          {analysisError ? (
            <p
              aria-live="polite"
              className="text-sm text-red-700"
              role="alert"
            >
              {analysisError}
            </p>
          ) : null}
          {analysisNotice ? (
            <p
              aria-live="polite"
              className="text-sm text-slate-600"
              role="status"
            >
              {analysisNotice}
            </p>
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
          <Button
            disabled={
              !file ||
              Boolean(selectionError) ||
              isProcessing ||
              isAnalyzing ||
              (usesBackgroundRemoval && !metricsConsent) ||
              (usesBackgroundRemoval && !maskBlob)
            }
            type="submit"
          >
            {isProcessing
              ? "Updating preview..."
              : mode === "background"
                ? "Remove background"
                : mode === "passport"
                  ? "Create passport photo"
                  : "Preview changes now"}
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
        title={
          processed
            ? mode === "background"
              ? "Background removed"
              : "Image preview"
            : file
              ? mode === "background"
                ? "Preview the removed background"
                : "Preview your image"
              : "Your result"
        }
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
                  <div
                    className="relative h-72 overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                    style={{
                      backgroundImage:
                        "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)",
                      backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
                      backgroundSize: "16px 16px",
                    }}
                  >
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

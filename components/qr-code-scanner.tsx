"use client";

import { useEffect, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";
import { CalculatorPanel } from "@/components/calculator-fields";
import { Button, FileDropBox } from "@/components/tool-controls";
import { ResultCard } from "@/components/result-card";
import {
  getOperationSizeError,
  MAX_OPERATION_SIZE_LABEL,
} from "@/lib/file-limits";

type ScanMode = "camera" | "image";

function getImageFileError(file: File): string | null {
  if (
    !file.type.startsWith("image/") &&
    !/\.(avif|bmp|gif|jpe?g|png|tiff?|webp)$/i.test(file.name)
  ) {
    return `"${file.name}" is not a supported image file. Choose an image.`;
  }
  return getOperationSizeError([file]);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "The QR scanner failed for an unknown reason.";
}

function getCameraErrorMessage(error: unknown): string {
  if (error instanceof Error && error.name === "NotAllowedError") {
    return "Camera permission was denied. Allow camera access or upload an image instead.";
  }
  if (error instanceof Error && error.name === "NotFoundError") {
    return "No camera was found. Upload an image instead.";
  }
  return `Could not start the camera: ${getErrorMessage(error)}`;
}

export function QrCodeScanner() {
  const [mode, setMode] = useState<ScanMode>("camera");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [isCameraRunning, setIsCameraRunning] = useState(false);
  const [isScanningImage, setIsScanningImage] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const cameraRequestIdRef = useRef(0);
  const imageScanIdRef = useRef(0);
  const imageUrlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      cameraRequestIdRef.current += 1;
      imageScanIdRef.current += 1;
      controlsRef.current?.stop();
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
        imageUrlRef.current = null;
      }
    },
    [],
  );

  function stopCamera() {
    cameraRequestIdRef.current += 1;
    controlsRef.current?.stop();
    controlsRef.current = null;
    setIsCameraRunning(false);
    setIsStartingCamera(false);
    setStatus("Camera stopped.");
  }

  function cancelImageScan() {
    imageScanIdRef.current += 1;
    setIsScanningImage(false);
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = null;
    }
  }

  function changeMode(nextMode: ScanMode) {
    stopCamera();
    cancelImageScan();
    setError("");
    setStatus("");
    setSelectedFileName("");
    setMode(nextMode);
  }

  async function startCamera() {
    if (!window.isSecureContext) {
      setError("Camera scanning requires HTTPS or localhost.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser does not support camera access. Upload an image instead.");
      return;
    }
    if (!videoRef.current) {
      setError("The camera preview is not ready. Try again.");
      return;
    }

    const requestId = cameraRequestIdRef.current + 1;
    cameraRequestIdRef.current = requestId;
    setResult("");
    setError("");
    setStatus("Requesting camera access...");
    setIsStartingCamera(true);

    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (cameraRequestIdRef.current !== requestId) return;

      const reader = new BrowserQRCodeReader();
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (decoded, scanError, activeControls) => {
          if (cameraRequestIdRef.current !== requestId) {
            activeControls.stop();
            return;
          }

          if (decoded) {
            setResult(decoded.getText());
            setError("");
            setStatus("QR code detected. The camera has stopped.");
            activeControls.stop();
            controlsRef.current = null;
            cameraRequestIdRef.current += 1;
            setIsCameraRunning(false);
            setIsStartingCamera(false);
          } else if (
            scanError &&
            scanError.name !== "NotFoundException"
          ) {
            setError(`Camera scan failed: ${getErrorMessage(scanError)}`);
            setStatus("");
            activeControls.stop();
            controlsRef.current = null;
            cameraRequestIdRef.current += 1;
            setIsCameraRunning(false);
            setIsStartingCamera(false);
          }
        },
      );

      if (cameraRequestIdRef.current !== requestId) {
        controls.stop();
        return;
      }
      controlsRef.current = controls;
      setIsCameraRunning(true);
      setStatus("Camera is ready. Point it at a QR code.");
    } catch (caught) {
      if (cameraRequestIdRef.current === requestId) {
        setError(getCameraErrorMessage(caught));
        setStatus("");
        setIsCameraRunning(false);
      }
    } finally {
      if (cameraRequestIdRef.current === requestId) {
        setIsStartingCamera(false);
      }
    }
  }

  async function scanImage(file: File) {
    setSelectedFileName(file.name);
    stopCamera();
    cancelImageScan();
    setResult("");
    setStatus("");
    const validationError = getImageFileError(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    const scanId = imageScanIdRef.current + 1;
    imageScanIdRef.current = scanId;
    const imageUrl = URL.createObjectURL(file);
    imageUrlRef.current = imageUrl;
    setResult("");
    setError("");
    setStatus("Scanning the image in your browser...");
    setIsScanningImage(true);

    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (imageScanIdRef.current !== scanId) return;

      const reader = new BrowserQRCodeReader();
      const decoded = await reader.decodeFromImageUrl(imageUrl);
      if (imageScanIdRef.current !== scanId) return;

      setResult(decoded.getText());
      setStatus("QR code detected. The image stayed on your device.");
    } catch (caught) {
      if (imageScanIdRef.current === scanId) {
        setError(
          caught instanceof Error && caught.name === "NotFoundException"
            ? "No QR code was found in the selected image."
            : `Could not scan the image: ${getErrorMessage(caught)}`,
        );
        setStatus("");
      }
    } finally {
      if (imageUrlRef.current === imageUrl) {
        URL.revokeObjectURL(imageUrl);
        imageUrlRef.current = null;
      }
      if (imageScanIdRef.current === scanId) {
        setIsScanningImage(false);
      }
    }
  }

  function reset() {
    stopCamera();
    cancelImageScan();
    setResult("");
    setError("");
    setStatus("");
    setSelectedFileName("");
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <CalculatorPanel>
        <div className="space-y-5">
          <div>
            <h2 className="font-semibold text-slate-950">Choose how to scan</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              QR codes are decoded in your browser. Camera access requires
              permission and a secure connection.
            </p>
          </div>

          <div
            aria-label="QR scanning method"
            className="flex flex-wrap gap-2"
            role="group"
          >
            <Button
              aria-pressed={mode === "camera"}
              onClick={() => changeMode("camera")}
              variant={mode === "camera" ? "primary" : "secondary"}
            >
              Use camera
            </Button>
            <Button
              aria-pressed={mode === "image"}
              onClick={() => changeMode("image")}
              variant={mode === "image" ? "primary" : "secondary"}
            >
              Upload image
            </Button>
          </div>

          {mode === "camera" ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                <video
                  autoPlay
                  className="min-h-64 max-h-80 w-full object-contain"
                  muted
                  playsInline
                  ref={videoRef}
                />
                {!isCameraRunning && !isStartingCamera ? (
                  <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-white/80">
                    Camera preview will appear here.
                  </p>
                ) : null}
              </div>
              <Button
                className="w-full"
                onClick={
                  isCameraRunning || isStartingCamera
                    ? stopCamera
                    : startCamera
                }
                variant={isCameraRunning || isStartingCamera ? "secondary" : "primary"}
              >
                {isCameraRunning
                  ? "Stop camera"
                  : isStartingCamera
                    ? "Cancel camera request"
                    : "Start camera"}
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <FileDropBox
                accept="image/*"
                description={`Choose a QR-code image · up to ${MAX_OPERATION_SIZE_LABEL}`}
                onFileSelect={scanImage}
              />
              {selectedFileName ? (
                <p className="truncate text-sm text-slate-600">
                  Selected:{" "}
                  <span className="font-medium">{selectedFileName}</span>
                </p>
              ) : null}
            </div>
          )}

          {error ? (
            <p aria-live="polite" className="text-sm text-red-700" role="alert">
              {error}
            </p>
          ) : null}
          {status ? (
            <p aria-live="polite" className="text-sm text-slate-600" role="status">
              {status}
            </p>
          ) : null}
          {isScanningImage ? (
            <progress
              aria-label="QR image scan progress"
              className="h-2 w-full accent-indigo-600"
            />
          ) : null}
        </div>
      </CalculatorPanel>

      <ResultCard
        copyText={result || undefined}
        description={
          result
            ? "Decoded QR code contents. Copy the text to use it."
            : "The decoded QR code contents will appear here."
        }
        emptyState="Start the camera or upload an image containing a QR code."
        onReset={reset}
        resetLabel="Clear"
        title={result ? "QR code scanned" : "Scan result"}
      >
        {result ? (
          <p className="break-words whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 px-4 py-4 font-mono text-sm text-slate-800">
            {result}
          </p>
        ) : null}
      </ResultCard>
    </div>
  );
}

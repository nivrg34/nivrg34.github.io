export type FaceBounds = {
  xCenter: number;
  yCenter: number;
  width: number;
  height: number;
};

export type AutoCropSettings = {
  focalX: number;
  focalY: number;
  zoom: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function getAutoCropSettings(
  sourceWidth: number,
  sourceHeight: number,
  aspectRatio: number,
  face: FaceBounds,
): AutoCropSettings {
  if (
    !Number.isFinite(sourceWidth) ||
    sourceWidth < 1 ||
    !Number.isFinite(sourceHeight) ||
    sourceHeight < 1 ||
    !Number.isFinite(aspectRatio) ||
    aspectRatio <= 0 ||
    !Number.isFinite(face.xCenter) ||
    !Number.isFinite(face.yCenter) ||
    !Number.isFinite(face.width) ||
    face.width <= 0 ||
    !Number.isFinite(face.height) ||
    face.height <= 0
  ) {
    throw new Error("A valid image size, photo size, and face are required.");
  }

  const baseCropWidth = Math.min(sourceWidth, sourceHeight * aspectRatio);
  const baseCropHeight = Math.min(sourceHeight, sourceWidth / aspectRatio);
  const faceHeight = face.height * sourceHeight;
  const targetZoom = (baseCropHeight * 0.34 * 100) / faceHeight;
  const zoom = Math.round(clamp(targetZoom, 100, 300) / 5) * 5;
  const cropWidth = baseCropWidth / (zoom / 100);
  const cropHeight = baseCropHeight / (zoom / 100);
  const maxX = sourceWidth - cropWidth;
  const maxY = sourceHeight - cropHeight;
  const cropX = face.xCenter * sourceWidth - cropWidth / 2;
  const cropY = face.yCenter * sourceHeight - cropHeight * 0.4;

  return {
    focalX: maxX > 0 ? clamp((cropX / maxX) * 100, 0, 100) : 50,
    focalY: maxY > 0 ? clamp((cropY / maxY) * 100, 0, 100) : 50,
    zoom,
  };
}

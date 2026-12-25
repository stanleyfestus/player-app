// Helpers for the profile photo. The player picks a photo, moves and zooms it
// inside a square frame (AvatarCropper), and the part inside the frame is cut
// out and shrunk to a small square JPEG (a "data URL" string), so it can be
// stored in the database without any file-storage service. A 256x256 JPEG is
// roughly 15-30 kB.
const SIZE = 256;
const MAX_CHARS = 85_000; // stays under the backend's 90,000-character limit

export const MAX_ZOOM = 4;

// A photo that has been loaded into the browser, ready to be shown and cut.
export interface LoadedImage {
  element: HTMLImageElement;
  width: number;
  height: number;
  // Revokes the temporary address the browser made for the file.
  release: () => void;
}

// The part of the photo to keep, in the photo's own pixels.
export interface CropRect {
  sx: number;
  sy: number;
  side: number;
}

// What the player has set in the cropper:
//   zoom   1 = the photo just covers the frame, up to MAX_ZOOM
//   offset where the photo's top-left corner sits inside the frame, in the
//          frame's own pixels (0,0 = corner to corner; negative = shifted)
export interface CropView {
  zoom: number;
  x: number;
  y: number;
}

export function loadImageFromFile(file: File): Promise<LoadedImage> {
  if (!file.type.startsWith('image/')) {
    return Promise.reject(new Error('Please choose an image file'));
  }
  const url = URL.createObjectURL(file);
  return new Promise<LoadedImage>((resolve, reject) => {
    const element = new Image();
    element.onload = () =>
      resolve({
        element,
        width: element.naturalWidth || element.width,
        height: element.naturalHeight || element.height,
        release: () => URL.revokeObjectURL(url),
      });
    element.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image'));
    };
    element.src = url;
  });
}

// How many screen pixels one photo pixel takes up in the frame. At zoom 1 the
// photo's shorter side exactly fills the frame, so it always covers it.
export function scaleFor(imgW: number, imgH: number, frame: number, zoom: number): number {
  return (frame / Math.min(imgW, imgH)) * zoom;
}

// Keeps the photo covering the whole frame: you can't drag it so far that an
// empty strip shows. Also keeps zoom within its limits.
export function clampView(
  imgW: number,
  imgH: number,
  frame: number,
  view: CropView,
): CropView {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom));
  const s = scaleFor(imgW, imgH, frame, zoom);
  const minX = frame - imgW * s;
  const minY = frame - imgH * s;
  return {
    zoom,
    x: Math.min(0, Math.max(minX, view.x)),
    y: Math.min(0, Math.max(minY, view.y)),
  };
}

// The starting view: zoom 1, photo centred.
export function initialView(imgW: number, imgH: number, frame: number): CropView {
  const s = scaleFor(imgW, imgH, frame, 1);
  return clampView(imgW, imgH, frame, {
    zoom: 1,
    x: (frame - imgW * s) / 2,
    y: (frame - imgH * s) / 2,
  });
}

// Changes the zoom but keeps whatever is in the middle of the frame in the
// middle, so zooming doesn't make the face slide away.
export function zoomView(
  imgW: number,
  imgH: number,
  frame: number,
  view: CropView,
  newZoom: number,
): CropView {
  const oldS = scaleFor(imgW, imgH, frame, view.zoom);
  const centreX = (frame / 2 - view.x) / oldS; // photo pixel at the frame's centre
  const centreY = (frame / 2 - view.y) / oldS;
  const zoom = Math.min(MAX_ZOOM, Math.max(1, newZoom));
  const newS = scaleFor(imgW, imgH, frame, zoom);
  return clampView(imgW, imgH, frame, {
    zoom,
    x: frame / 2 - centreX * newS,
    y: frame / 2 - centreY * newS,
  });
}

// Which square of the photo (in photo pixels) is inside the frame.
export function cropRectFor(
  imgW: number,
  imgH: number,
  frame: number,
  view: CropView,
): CropRect {
  const v = clampView(imgW, imgH, frame, view);
  const s = scaleFor(imgW, imgH, frame, v.zoom);
  return { sx: -v.x / s, sy: -v.y / s, side: frame / s };
}

// Cuts the chosen square out of the photo and scales it to SIZE x SIZE.
export function cropToDataUrl(image: LoadedImage, rect: CropRect): string {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process that image');
  // A transparent PNG would turn black as a JPEG, so paint white first.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(image.element, rect.sx, rect.sy, rect.side, rect.side, 0, 0, SIZE, SIZE);

  // Lower the quality a little at a time if a detailed photo is too big.
  for (const quality of [0.85, 0.7, 0.55, 0.4]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_CHARS) return dataUrl;
  }
  throw new Error('That image is too detailed, please try a different one');
}

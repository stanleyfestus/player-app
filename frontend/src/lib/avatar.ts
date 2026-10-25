// Turns a photo picked from the player's device into a small square JPEG
// (a "data URL" string) so it can be stored in the database without any
// file-storage service. A 256x256 JPEG is roughly 15-30 kB.
const SIZE = 256;
const MAX_CHARS = 85_000; // stays under the backend's 90,000-character limit

export async function resizeImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file');

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image'));
      el.src = url;
    });

    // Centre-crop to a square, then scale down to SIZE x SIZE.
    const side = Math.min(img.width, img.height);
    const sx = (img.width - side) / 2;
    const sy = (img.height - side) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not process that image');
    ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);

    // Lower the quality a little at a time if a detailed photo is too big.
    for (const quality of [0.85, 0.7, 0.55, 0.4]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_CHARS) return dataUrl;
    }
    throw new Error('That image is too detailed, please try a different one');
  } finally {
    URL.revokeObjectURL(url);
  }
}

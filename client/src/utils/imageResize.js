const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 200 * 1024;

/**
 * Resizes an uploaded image in the browser to JPEG/WebP under 200 KB for MongoDB storage.
 */
export function resizeImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected.'));
    if (!ALLOWED_TYPES.has(file.type)) {
      return reject(new Error('Only JPEG, PNG, and WebP images are allowed.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image data.'));
      img.onload = () => {
        const maxDim = 480;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const tryFormat = (mime, quality) => canvas.toDataURL(mime, quality);
        let output = tryFormat('image/webp', 0.82);
        if (!output.startsWith('data:image/webp')) {
          output = tryFormat('image/jpeg', 0.82);
        }

        let quality = 0.72;
        while (output.length * 0.75 > MAX_BYTES && quality >= 0.35) {
          output = tryFormat('image/jpeg', quality);
          quality -= 0.1;
        }

        if (output.length * 0.75 > MAX_BYTES) {
          return reject(new Error('Image is still larger than 200 KB after compression. Try a smaller image.'));
        }
        resolve(output);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

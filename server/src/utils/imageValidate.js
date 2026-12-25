const MAX_IMAGE_BYTES = 200 * 1024; // 200 KB

const DATA_URL_REGEX = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

function detectMagicMime(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 12 &&
    buffer.slice(0, 4).toString('ascii') === 'RIFF' &&
    buffer.slice(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function validatePhotoDataUrl(dataUrl) {
  if (dataUrl === undefined || dataUrl === null || dataUrl === '') return { ok: true, value: null };
  if (typeof dataUrl !== 'string') {
    return { ok: false, error: 'Photo must be a valid image data URL.' };
  }

  const match = dataUrl.match(DATA_URL_REGEX);
  if (!match) {
    return { ok: false, error: 'Only JPEG, PNG, and WebP images are allowed.' };
  }

  const declaredMime = match[1];
  const base64 = match[2];
  const buffer = Buffer.from(base64, 'base64');

  if (buffer.length > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'Photo must be smaller than 200 KB.' };
  }

  const detectedMime = detectMagicMime(buffer);
  if (!detectedMime || detectedMime !== declaredMime) {
    return { ok: false, error: 'Image content does not match the declared JPEG, PNG, or WebP format.' };
  }

  return { ok: true, value: dataUrl };
}

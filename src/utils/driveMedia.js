const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB max input before client optimization

/**
 * Extracts a Google Drive file ID from common Drive or lh3 URLs.
 */
export function extractDriveFileId(url) {
  const s = String(url || '').trim();
  if (!s) return '';

  const patterns = [
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/thumbnail\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/uc\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/open\?(?:[^#]*&)?id=([a-zA-Z0-9_-]{10,})/,
  ];

  for (const regex of patterns) {
    const m = s.match(regex);
    if (m && m[1]) return m[1];
  }
  return '';
}

/**
 * Builds ordered <img> URL candidates so Google Drive images render reliably across browsers.
 */
export function getImageDisplayCandidates(rawUrl) {
  const src = String(rawUrl || '').trim();
  if (!src) return [];

  const fileId = extractDriveFileId(src);
  if (!fileId) {
    return [src];
  }

  const candidates = [
    `https://lh3.googleusercontent.com/d/${fileId}=w1600`,
    `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`,
    `https://drive.google.com/uc?export=view&id=${fileId}`,
  ];

  // Never put Drive HTML viewer links ahead of direct CDN image endpoints
  if (!candidates.includes(src) && !/drive\.google\.com\/(file\/d|open)/i.test(src)) {
    candidates.unshift(src);
  }
  return candidates;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('File bukan gambar valid atau rusak.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Validates and resizes/compresses an uploaded Avatar or Banner image
 * into compact JPEG/PNG base64 for fast, reliable upload via Apps Script to Google Drive.
 */
export async function prepareProfileImageForUpload(file, mediaType = 'avatar') {
  if (!file) {
    throw new Error('Silakan pilih file gambar terlebih dahulu.');
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (file.type && !allowedTypes.includes(file.type.toLowerCase())) {
    throw new Error('Format gambar harus JPG, PNG, WebP, atau GIF.');
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Ukuran file maksimal 10 MB.');
  }

  const isBanner = mediaType === 'banner';
  const maxWidth = isBanner ? 1600 : 512;
  const maxHeight = isBanner ? 760 : 512;

  const img = await loadImageElement(file);
  const ratio = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
  const targetWidth = Math.max(1, Math.round(img.width * ratio));
  const targetHeight = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar kanvas.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const preferPng = file.type === 'image/png' && !isBanner;
  const outputMime = preferPng ? 'image/png' : 'image/jpeg';
  const quality = isBanner ? 0.84 : 0.88;

  let dataUrl = canvas.toDataURL(outputMime, quality);
  // Keep payload lean (< ~1.4 MB base64) so Apps Script executes swiftly
  if (dataUrl.length > 1800000 && outputMime !== 'image/jpeg') {
    dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  }
  const finalMime = dataUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
  const base64Data = dataUrl.split(',')[1] || '';
  const ext = finalMime === 'image/png' ? 'png' : 'jpg';
  const cleanOrig = String(file.name || mediaType)
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);

  return {
    mediaType: isBanner ? 'banner' : 'avatar',
    fileName: `${isBanner ? 'banner' : 'avatar'}-${cleanOrig || 'img'}-${Date.now()}.${ext}`,
    mimeType: finalMime,
    base64Data,
    previewDataUrl: dataUrl,
    width: targetWidth,
    height: targetHeight,
    sizeBytes: Math.round((base64Data.length * 3) / 4),
  };
}

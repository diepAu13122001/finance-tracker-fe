/** Kích thước sau khi thu nhỏ để cạnh dài nhất ≤ maxSide (giữ tỉ lệ, không phóng to) */
export const fitWithin = (width: number, height: number, maxSide: number) => {
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width, height };
  const scale = maxSide / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
};

/** Bỏ tiền tố "data:image/...;base64," */
export const stripDataUrl = (dataUrl: string) => dataUrl.slice(dataUrl.indexOf(",") + 1);

/**
 * Thu nhỏ ảnh chụp màn hình trước khi gửi AI: cạnh dài ≤ 1600px, JPEG 85%.
 * Ảnh màn hình điện thoại 3–5MB còn ~200–400KB → gửi nhanh, tốn ít token, chữ vẫn đọc rõ.
 * Ảnh không được lưu ở đâu — chỉ đọc rồi bỏ.
 */
export const compressImage = async (
  file: File,
  maxSide = 1600,
  quality = 0.85,
): Promise<{ imageBase64: string; mimeType: string; previewUrl: string }> => {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("image-load-failed"));
      el.src = url;
    });
    const { width, height } = fitWithin(img.naturalWidth, img.naturalHeight, maxSide);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas-unavailable");
    ctx.fillStyle = "#fff"; // PNG trong suốt → nền trắng cho JPEG
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    return { imageBase64: stripDataUrl(dataUrl), mimeType: "image/jpeg", previewUrl: dataUrl };
  } finally {
    URL.revokeObjectURL(url);
  }
};

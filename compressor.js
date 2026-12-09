// Compress photos locally using a selectable maximum size.
export const IMAGE_LIMIT = 30 * 1024;
export async function compressPhoto(file, limit = IMAGE_LIMIT) {
  if (![30*1024, 100*1024].includes(limit)) throw new Error('Límite de imagen inválido');
  if (file.size <= limit && /^(image\/jpeg|image\/png|image\/webp)$/.test(file.type)) return file;
  if (!file.type.startsWith('image/')) throw new Error('Selecciona una imagen');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo iniciar el compresor');
    let scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 18; attempt++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.9, 0.75, 0.6, 0.45, 0.3, 0.15]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality));
        if (blob && blob.type === 'image/webp' && blob.size <= limit) {
          return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', {type: blob.type});
        }
      }
      scale *= 0.75;
    }
    throw new Error('No se pudo comprimir la imagen a '+(limit/1024)+' KB');
  } finally { bitmap.close(); }
}
export async function prepareUpload(file, imageLimit = IMAGE_LIMIT) {
  if (file.type.startsWith('image/')) return compressPhoto(file, imageLimit);
  const limit = file.type.startsWith('audio/') ? 5 * 1024 * 1024 : file.type.startsWith('video/') ? 30 * 1024 * 1024 : 0;
  if (!limit || file.size > limit) throw new Error('Tipo o tamaño de archivo no permitido');
  return file;
}

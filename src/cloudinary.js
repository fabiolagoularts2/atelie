const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';

export const isCloudinaryConfigured = Boolean(
  CLOUD_NAME &&
    UPLOAD_PRESET &&
    !CLOUD_NAME.includes('COLE_SEU') &&
    !UPLOAD_PRESET.includes('COLE_SEU')
);

export function optimizeCloudinaryUrl(url, width = 700) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
}

export async function uploadImageToCloudinary(file) {
  if (!isCloudinaryConfigured) {
    throw new Error('Configure VITE_CLOUDINARY_CLOUD_NAME e VITE_CLOUDINARY_UPLOAD_PRESET nas variáveis de ambiente.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Erro ao enviar foto para o Cloudinary.');
  }

  const data = await response.json();
  return data.secure_url;
}

function cleanEnv(val) {
  return typeof val === 'string' ? val.trim() : '';
}

export const CLOUDINARY_CLOUD_NAME = cleanEnv(
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
);

export const CLOUDINARY_UPLOAD_PRESET =
  cleanEnv(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET) ||
  cleanEnv(import.meta.env.VITE_CLOUDINA_PLOAD_PRESET) ||
  'atelie_catalogo';

export const isCloudinaryConfigured = Boolean(
  CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET
);

const MAX_FILE_SIZE_MB = 10;

export function validateImageFile(file) {
  if (!file) return 'Nenhum arquivo selecionado.';
  if (file.type && !file.type.startsWith('image/')) {
    return `O arquivo "${file.name}" não é uma imagem válida.`;
  }
  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > MAX_FILE_SIZE_MB) {
    return `A imagem "${file.name}" excede o limite de ${MAX_FILE_SIZE_MB} MB (${sizeMb.toFixed(1)} MB).`;
  }
  return null;
}

export async function uploadToCloudinary(file) {
  if (!isCloudinaryConfigured) {
    throw new Error(
      'Cloudinary não configurado. Verifique VITE_CLOUDINARY_CLOUD_NAME e VITE_CLOUDINARY_UPLOAD_PRESET na Vercel.'
    );
  }

  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  let response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: formData }
    );
  } catch {
    throw new Error(
      'Erro de conexão ao enviar a imagem para o Cloudinary. Verifique sua internet.'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const cloudMsg = data?.error?.message || `HTTP ${response.status}`;
    if (cloudMsg.toLowerCase().includes('preset')) {
      throw new Error(
        `Upload Preset "${CLOUDINARY_UPLOAD_PRESET}" inválido ou não configurado como "Unsigned" no Cloudinary (${cloudMsg}).`
      );
    }
    if (cloudMsg.toLowerCase().includes('cloud_name') || response.status === 401) {
      throw new Error(
        `Cloud Name "${CLOUDINARY_CLOUD_NAME}" inválido ou não autorizado no Cloudinary (${cloudMsg}).`
      );
    }
    throw new Error(`Falha no Cloudinary: ${cloudMsg}`);
  }

  if (!data?.secure_url) {
    throw new Error('O Cloudinary não retornou a URL da imagem enviada.');
  }

  return data.secure_url;
}

export function optimizeCloudinaryUrl(url, width = 800) {
  if (!url || typeof url !== 'string') return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  if (url.includes('/upload/f_auto')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
}

import { showToast } from './toastConfig';

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'gramayu';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'gramayu_profile';

export const uploadImageToCloudinary = async (file: File): Promise<string | null> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('cloud_name', CLOUDINARY_CLOUD_NAME);

  try {
    const toastId = showToast.loading('Uploading image...');
    
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error('Upload failed');
    }

    const data = await response.json();
    
    showToast.update(toastId, 'Image uploaded successfully!', 'success');
    return data.secure_url || data.url;
  } catch (error: any) {
    showToast.error(error.message || 'Failed to upload image to Cloudinary');
    return null;
  }
};

export const validateImageFile = (file: File): boolean => {
  const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const maxSize = 5 * 1024 * 1024; // 5MB

  if (!validTypes.includes(file.type)) {
    showToast.error('Invalid file type. Please upload a JPG, PNG, GIF, or WebP image.');
    return false;
  }

  if (file.size > maxSize) {
    showToast.error('File size is too large. Maximum size is 5MB.');
    return false;
  }

  return true;
};

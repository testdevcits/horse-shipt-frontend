export const MAX_IMAGE_UPLOAD_SIZE = 1 * 1024 * 1024;
export const MAX_IMAGE_UPLOAD_SIZE_LABEL = "1 MB";
export const MAX_CHAT_PDF_UPLOAD_SIZE = 10 * 1024 * 1024;
export const MAX_CHAT_PDF_UPLOAD_SIZE_LABEL = "10 MB";

export const IMAGE_SIZE_ERROR = `Image size must be ${MAX_IMAGE_UPLOAD_SIZE_LABEL} or less.`;

export const isImageFile = (file) =>
  Boolean(file?.type && file.type.startsWith("image/"));

export const isPdfFile = (file) => file?.type === "application/pdf";

export const isImageTooLarge = (file) =>
  isImageFile(file) && Number(file.size || 0) > MAX_IMAGE_UPLOAD_SIZE;

export const validateImageUpload = (
  file,
  {
    requireImage = true,
    maxSizeBytes = MAX_IMAGE_UPLOAD_SIZE,
    maxSizeLabel = MAX_IMAGE_UPLOAD_SIZE_LABEL,
  } = {}
) => {
  if (!file) return "";

  if (requireImage && !isImageFile(file)) {
    return "Please upload a valid image file.";
  }

  if (Number(file.size || 0) > maxSizeBytes) {
    return `Image size must be ${maxSizeLabel} or less.`;
  }

  return "";
};

export const validateChatAttachmentUpload = (file) => {
  if (!file) return "";

  if (!isImageFile(file) && !isPdfFile(file)) {
    return "Please upload a valid image or PDF file.";
  }

  if (isImageTooLarge(file)) {
    return IMAGE_SIZE_ERROR;
  }

  if (isPdfFile(file) && Number(file.size || 0) > MAX_CHAT_PDF_UPLOAD_SIZE) {
    return `PDF size must be ${MAX_CHAT_PDF_UPLOAD_SIZE_LABEL} or less.`;
  }

  return "";
};

export const getFileSizeError = (file) =>
  isImageTooLarge(file) ? IMAGE_SIZE_ERROR : "";

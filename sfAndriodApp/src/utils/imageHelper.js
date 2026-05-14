/**
 * Constructs a proper, publicly accessible profile image URL.
 * Handles all stored formats:
 *   - Full correct URL:  https://sf.doaguru.com/uploads/photo.jpg
 *   - Localhost URL:     http://localhost:8080/uploads/photo.jpg
 *   - Relative path:    uploads/photo.jpg
 *   - Null/empty:       returns a fallback avatar
 */
const BASE_URL = 'https://sf.doaguru.com';

export const getProfileImageUrl = (profileIMG, fullName = 'User') => {
  if (!profileIMG || profileIMG.trim() === '') {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=4f46e5&color=fff&size=128`;
  }

  // If it contains 'uploads/', extract the relative path and prefix with known base
  const uploadsIndex = profileIMG.indexOf('uploads/');
  if (uploadsIndex !== -1) {
    const relativePath = profileIMG.substring(uploadsIndex);
    return `${BASE_URL}/${relativePath}`;
  }

  // If it's already a valid public URL, use directly
  if (profileIMG.startsWith('https://')) {
    return profileIMG;
  }

  // For any other format, prefix with base URL
  return `${BASE_URL}/${profileIMG}`;
};

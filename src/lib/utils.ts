/**
 * Single source of truth for backend URLs.
 * All files should import these instead of reading env vars directly.
 * Set NEXT_PUBLIC_API_URL in .env.local (e.g. https://api.maybeart.io/api)
 */
// export const API_BASE = process.env.NEXT_PUBLIC_API_URL!;
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4501/api' ;

  // export const BACKEND_URL = API_BASE.replace(/\/api\/?$/, '');
export const BACKEND_URL = API_BASE 

/**
 * Build the full URL for NFT/user images stored on the backend.
 * Backend stores paths like "/uploads/nfts/filename.jpg"
 * This prepends the backend base URL so Next/Image can load them.
 */
export const getImageUrl = (imagePath: string | undefined | null): string => {
  if (!imagePath || imagePath.trim() === '') return '/placeholder-nft.png';

  // Already a full URL (external images, Arweave, etc.)
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }

  // Backend-relative path like "/uploads/nfts/filename.jpg"
  return `${BACKEND_URL}${imagePath.startsWith('/') ? imagePath : `/${imagePath}`}`;
};

/**
 * Utility functions for handling media URLs
 */

/**
 * Constructs a full media URL from a relative or absolute path
 * @param url - The media URL (relative or absolute)
 * @returns Full URL with proper base path
 */
export const getMediaUrl = (url: string): string => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  
  const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
  return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
};

/**
 * Gets the API base URL from environment variables
 * @returns The base API URL
 */
export const getApiBaseUrl = (): string => {
  return process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
};

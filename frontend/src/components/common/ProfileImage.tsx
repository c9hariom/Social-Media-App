import React, { useState } from 'react';

interface ProfileImageProps {
  src?: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  onClick?: () => void;
}

const ProfileImage: React.FC<ProfileImageProps> = ({ 
  src, 
  alt, 
  size = 'md', 
  className = '',
  onClick 
}) => {
  const [imageError, setImageError] = useState(false);

  // Size classes
  const sizeClasses = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  // Fallback image
  const fallbackUrl = 'https://via.placeholder.com/150?text=' + (alt.charAt(0).toUpperCase() || 'U');

  // Use the src directly (like PostFeed does) and add cache busting for profile pictures
  let imageUrl = src || fallbackUrl;
  
  // Add cache busting for profile pictures to ensure they update immediately
  if (src && !imageError && src.includes('/uploads/profile_images/')) {
    const separator = src.includes('?') ? '&' : '?';
    imageUrl = `${src}${separator}t=${Date.now()}`;
  }

  console.log('ProfileImage Debug:', {
    originalSrc: src,
    finalSrc: imageError ? fallbackUrl : imageUrl,
    size,
    alt,
    hasError: imageError
  });

  return (
    <img
      src={imageError ? fallbackUrl : imageUrl}
      alt={alt}
      className={`rounded-full object-cover ${sizeClasses[size]} ${className}`}
      onError={() => setImageError(true)}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    />
  );
};

export default ProfileImage;

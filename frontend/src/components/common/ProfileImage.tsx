import React, { useState } from 'react';

interface ProfileImageProps {
  src: string;
  alt: string;
  size?: 'small' | 'medium' | 'large';
  className?: string;
  onClick?: () => void;
}

const ProfileImage: React.FC<ProfileImageProps> = ({
  src,
  alt,
  size = 'medium',
  className = '',
  onClick
}) => {
  const [imageError, setImageError] = useState(false);

  const getSizeClasses = () => {
    switch (size) {
      case 'small':
        return 'w-8 h-8';
      case 'medium':
        return 'w-12 h-12';
      case 'large':
        return 'w-32 h-32';
      default:
        return 'w-12 h-12';
    }
  };

  const getImageUrl = (imageUrl: string) => {
    if (!imageUrl || imageUrl.startsWith('http')) {
      return imageUrl;
    }
    
    // For local images, just prepend the API URL
    const baseUrl = process.env.REACT_APP_API_URL;
    return `${baseUrl}${imageUrl}`;
  };

  // Generate different size URLs for profile images
  const getOptimizedImageUrl = (imageUrl: string) => {
    if (!imageUrl) return '';
    
    if (imageUrl.startsWith('http')) {
      return imageUrl;
    }
    
    const baseUrl = process.env.REACT_APP_API_URL;
    
    // If it's a profile image, try to use the appropriate size
    if (imageUrl.includes('/uploads/profile_images/')) {
      const basePath = imageUrl.replace('/uploads/profile_images/', '');
      const filename = basePath.split('/').pop();
      
      if (filename) {
        const sizeMap = {
          small: 'small',
          medium: 'medium', 
          large: 'large'
        };
        
        const sizePath = sizeMap[size];
        if (sizePath) {
          return `${baseUrl}/uploads/profile_images/${sizePath}/${filename}`;
        }
      }
    }
    
    return `${baseUrl}${imageUrl}`;
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const imageUrl = getOptimizedImageUrl(src);
  const fallbackUrl = 'https://via.placeholder.com/150?text=' + encodeURIComponent(alt.charAt(0).toUpperCase());

  return (
    <img
      src={imageError ? fallbackUrl : (imageUrl || fallbackUrl)}
      alt={alt}
      className={`${getSizeClasses()} rounded-full object-cover ${className}`}
      onClick={onClick}
      onError={handleImageError}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    />
  );
};

export default ProfileImage;

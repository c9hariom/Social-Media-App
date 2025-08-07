import React from 'react';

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

  return (
    <img
      src={getImageUrl(src) || 'https://via.placeholder.com/150'}
      alt={alt}
      className={`${getSizeClasses()} rounded-full object-cover ${className}`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    />
  );
};

export default ProfileImage;

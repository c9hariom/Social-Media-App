import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Edit, Camera, Settings, LogOut, User, Mail, MapPin, Globe, Calendar, Save, X, Upload, Heart, MessageCircle, Share2, ZoomIn, ZoomOut } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { apiService } from '../../services/api';
import { toast } from 'react-hot-toast';
import ProfileImage from '../common/ProfileImage';

interface ProfileForm {
  full_name: string;
  bio: string;
  location: string;
  website: string;
  birth_date: string;
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

const Profile: React.FC = () => {
  const { user, logout, updateUser } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showImageCropper, setShowImageCropper] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [cropArea, setCropArea] = useState<CropArea>({ x: 0, y: 0, width: 200, height: 200 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState<ProfileForm>({
    full_name: user?.full_name || '',
    bio: user?.bio || '',
    location: user?.location || '',
    website: user?.website || '',
    birth_date: user?.birth_date || '',
  });

  // Update form data when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || '',
        bio: user.bio || '',
        location: user.location || '',
        website: user.website || '',
        birth_date: user.birth_date || '',
      });
    }
  }, [user]);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    // Create preview for cropping
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setSelectedImage(e.target?.result as string);
        setImageSize({ width: img.width, height: img.height });
        setShowImageCropper(true);
        setZoom(1);
        // Reset crop area to center with profile size (400x400)
        const containerWidth = 400;
        const containerHeight = 400;
        const cropSize = Math.min(containerWidth, containerHeight) * 0.8;
        setCropArea({
          x: (containerWidth - cropSize) / 2,
          y: (containerHeight - cropSize) / 2,
          width: cropSize,
          height: cropSize
        });
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleCropAndUpload = async () => {
    if (!selectedImage || !imageRef.current) return;

    setIsUploading(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Calculate the actual crop coordinates based on zoom and container
        const containerRect = containerRef.current?.getBoundingClientRect();
        const imageRect = imageRef.current?.getBoundingClientRect();
        
        if (!containerRect || !imageRect) return;
        
        // Calculate the scale factor between displayed image and actual image
        const scaleX = img.width / imageRect.width;
        const scaleY = img.height / imageRect.height;
        
        // Calculate actual crop coordinates
        const actualCropX = (cropArea.x - (imageRect.left - containerRect.left)) * scaleX;
        const actualCropY = (cropArea.y - (imageRect.top - containerRect.top)) * scaleY;
        const actualCropWidth = cropArea.width * scaleX;
        const actualCropHeight = cropArea.height * scaleY;
        
        // Set canvas size to final profile image size (400x400)
        canvas.width = 400;
        canvas.height = 400;
        
        // Draw the cropped portion scaled to final size
        ctx?.drawImage(
          img,
          actualCropX, actualCropY, actualCropWidth, actualCropHeight,
          0, 0, 400, 400
        );
        
        // Convert to blob and upload
        canvas.toBlob(async (blob) => {
          if (!blob) {
            toast.error('Failed to process image');
            return;
          }

          const formData = new FormData();
          formData.append('file', blob, 'profile.jpg');
          
          const result = await apiService.uploadProfileImage(formData);
          
          // Update user profile picture
          await apiService.updateProfile({ profile_picture: result.url });
          
          // Update local user state
          if (user) {
            updateUser({ ...user, profile_picture: result.url });
          }
          
          toast.success('Profile picture updated successfully!');
          setShowImageCropper(false);
          setSelectedImage(null);
        }, 'image/jpeg', 0.9);
      };
      
      img.src = selectedImage;
    } catch (error: any) {
      toast.error('Failed to upload profile picture');
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const updatedUser = await apiService.updateProfile(formData);
      
      // Update local user state
      updateUser(updatedUser);
      
      toast.success('Profile updated successfully!');
      setIsEditing(false);
    } catch (error: any) {
      toast.error('Failed to update profile');
      console.error('Update error:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await apiService.logout();
      logout();
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      // Still logout locally even if API call fails
      logout();
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - cropArea.x, y: e.clientY - cropArea.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    
    // Constrain to container bounds
    const maxX = 400 - cropArea.width;
    const maxY = 400 - cropArea.height;
    
    setCropArea(prev => ({
      ...prev,
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.2, 0.5));
  };

  const handleResizeCrop = (direction: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const delta = 10;
    
    setCropArea(prev => {
      let newCrop = { ...prev };
      
      switch (direction) {
        case 'nw':
          newCrop.x = Math.max(0, prev.x - delta);
          newCrop.y = Math.max(0, prev.y - delta);
          newCrop.width = Math.min(400 - newCrop.x, prev.width + delta);
          newCrop.height = Math.min(400 - newCrop.y, prev.height + delta);
          break;
        case 'ne':
          newCrop.y = Math.max(0, prev.y - delta);
          newCrop.width = Math.min(400 - prev.x, prev.width + delta);
          newCrop.height = Math.min(400 - newCrop.y, prev.height + delta);
          break;
        case 'sw':
          newCrop.x = Math.max(0, prev.x - delta);
          newCrop.width = Math.min(400 - newCrop.x, prev.width + delta);
          newCrop.height = Math.min(400 - prev.y, prev.height + delta);
          break;
        case 'se':
          newCrop.width = Math.min(400 - prev.x, prev.width + delta);
          newCrop.height = Math.min(400 - prev.y, prev.height + delta);
          break;
      }
      
      return newCrop;
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-lg">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Profile</h2>
          <div className="flex space-x-2">
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Edit className="w-4 h-4" />
                <span>Edit</span>
              </button>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        {!isEditing ? (
          // View Mode - Instagram-like layout
          <div className="space-y-8">
            {/* Profile Header */}
            <div className="flex items-start space-x-8">
              {/* Profile Picture */}
              <div className="relative">
                <ProfileImage
                  src={user?.profile_picture || ''}
                  alt={user?.full_name || 'Profile'}
                  size="large"
                  className="border-4 border-gray-200"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-2 right-2 bg-blue-600 text-white rounded-full p-2 hover:bg-blue-700 transition-colors shadow-lg"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>

              {/* Profile Info */}
              <div className="flex-1">
                <div className="flex items-center space-x-4 mb-4">
                  <h1 className="text-2xl font-light text-gray-900">{user?.username}</h1>
                  {user?.is_verified && (
                    <div className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                      <span>✓ Verified</span>
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="flex space-x-8 mb-4">
                  <div className="text-center">
                    <span className="font-semibold text-gray-900">{user?.posts_count || 0}</span>
                    <span className="text-gray-600 ml-1">posts</span>
                  </div>
                  <div className="text-center">
                    <span className="font-semibold text-gray-900">{user?.followers_count || 0}</span>
                    <span className="text-gray-600 ml-1">followers</span>
                  </div>
                  <div className="text-center">
                    <span className="font-semibold text-gray-900">{user?.following_count || 0}</span>
                    <span className="text-gray-600 ml-1">following</span>
                  </div>
                </div>

                {/* Bio */}
                <div className="mb-4">
                  <h2 className="font-semibold text-gray-900 mb-1">{user?.full_name}</h2>
                  {user?.bio && (
                    <p className="text-gray-700 whitespace-pre-wrap">{user.bio}</p>
                  )}
                </div>

                {/* Profile Details */}
                <div className="space-y-2 text-sm text-gray-600">
                  {user?.location && (
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4" />
                      <span>{user.location}</span>
                    </div>
                  )}
                  {user?.website && (
                    <div className="flex items-center space-x-2">
                      <Globe className="w-4 h-4" />
                      <a 
                        href={user.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {user.website}
                      </a>
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4" />
                    <span>Joined {new Date(user?.created_at || '').toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity Placeholder */}
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No posts yet</h3>
                <p className="text-gray-600">Share your first post to see it here!</p>
              </div>
            </div>
          </div>
        ) : (
          // Edit Mode - Form
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-6">Edit Profile</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bio
                </label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={3}
                  placeholder="Tell us about yourself..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Where are you located?"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Website
                </label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://your-website.com"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Birth Date
                </label>
                <input
                  type="date"
                  value={formData.birth_date}
                  onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <button
                onClick={() => setIsEditing(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProfile}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Changes
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Enhanced Image Cropper Modal */}
      {showImageCropper && selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-2xl p-6 max-w-2xl w-full"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Crop Profile Picture</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleZoomOut}
                  className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                  disabled={zoom <= 0.5}
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-sm text-gray-600">{Math.round(zoom * 100)}%</span>
                <button
                  onClick={handleZoomIn}
                  className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                  disabled={zoom >= 3}
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => {
                    setShowImageCropper(false);
                    setSelectedImage(null);
                  }} 
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative w-full h-96 bg-gray-100 rounded-lg overflow-hidden mb-4">
              <div
                ref={containerRef}
                className="relative w-full h-full overflow-hidden"
                style={{ transform: `scale(${zoom})` }}
              >
                <img
                  ref={imageRef}
                  src={selectedImage}
                  alt="Crop preview"
                  className="w-full h-full object-contain"
                  draggable={false}
                />
                
                {/* Crop Area */}
                <div
                  className="absolute border-2 border-blue-500 bg-blue-500 bg-opacity-20 cursor-move"
                  style={{
                    left: cropArea.x,
                    top: cropArea.y,
                    width: cropArea.width,
                    height: cropArea.height,
                  }}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  {/* Resize Handles */}
                  <div
                    className="absolute -top-1 -left-1 w-3 h-3 bg-blue-500 rounded-full cursor-nw-resize"
                    onMouseDown={(e) => handleResizeCrop('nw', e)}
                  />
                  <div
                    className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full cursor-ne-resize"
                    onMouseDown={(e) => handleResizeCrop('ne', e)}
                  />
                  <div
                    className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 rounded-full cursor-sw-resize"
                    onMouseDown={(e) => handleResizeCrop('sw', e)}
                  />
                  <div
                    className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 rounded-full cursor-se-resize"
                    onMouseDown={(e) => handleResizeCrop('se', e)}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                <p>• Drag to move crop area</p>
                <p>• Use corner handles to resize</p>
                <p>• Use zoom controls to adjust view</p>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowImageCropper(false);
                    setSelectedImage(null);
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCropAndUpload}
                  disabled={isUploading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {isUploading ? 'Uploading...' : 'Crop & Upload'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Profile;

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Edit, Camera, Settings, LogOut, User, Mail, MapPin, Globe, Calendar, Save, X, Upload, Heart, MessageCircle, Share2, ZoomIn, ZoomOut } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { apiService } from '../../services/api';
import { toast } from 'react-hot-toast';
import ImageCropper from '../common/ImageCropper';

interface ProfileForm {
  full_name: string;
  bio: string;
  location: string;
  website: string;
  birth_date: string;
}

const Profile: React.FC = () => {
  const { user, logout, updateUser } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showImageCropper, setShowImageCropper] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      console.log('Profile: user?.profile_picture =', user?.profile_picture);
    }
  }, [user]);

  // Refresh user data when component mounts
  useEffect(() => {
    const refreshUserData = async () => {
      try {
        const userProfile = await apiService.getProfile();
        updateUser(userProfile);
      } catch (error) {
        console.error('Failed to refresh user data:', error);
      }
    };

    refreshUserData();
  }, [updateUser]);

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
        setSelectedImage(e.target?.result as string);
        setShowImageCropper(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCropAndUpload = async (croppedBlob: Blob) => {
    setIsUploading(true);
    try {
      console.log('Starting profile photo upload...');
      const formData = new FormData();
      formData.append('file', croppedBlob, 'profile.jpg');
          
      console.log('Uploading to API...');
      const result = await apiService.uploadProfileImage(formData);
      console.log('Upload result:', result);
      console.log('Upload result URL:', result.url);
          
      // Update user profile picture
      console.log('Updating profile with new picture URL:', result.url);
      const updatedProfile = await apiService.updateProfile({ profile_picture: result.url });
      console.log('Updated profile response:', updatedProfile);
          
      // Update local user state with the absolute URL from the backend response
      if (user && updatedProfile) {
        const updatedUser = { ...user, profile_picture: updatedProfile.profile_picture };
        console.log('Updating local user state with profile picture:', updatedProfile.profile_picture);
        console.log('Updated user object:', updatedUser);
        updateUser(updatedUser);
      }
          
      toast.success('Profile picture updated successfully!');
      setShowImageCropper(false);
      setSelectedImage(null);
    } catch (error: any) {
      console.error('Profile photo upload error:', error);
      toast.error(`Failed to upload profile picture: ${error.message || 'Unknown error'}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancelCrop = () => {
    setShowImageCropper(false);
    setSelectedImage(null);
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

            </div>
          </div>
      </div>

      <div className="p-4 lg:p-6">
        {!isEditing ? (
          // View Mode - Instagram-like layout
          <div className="space-y-6 lg:space-y-8">
            {/* Profile Header */}
            <div className="flex flex-col lg:flex-row lg:items-start space-y-6 lg:space-y-0 lg:space-x-8">
              {/* Profile Picture */}
              <div className="flex justify-center lg:justify-start">
              <div className="relative">
                <img
                  src={user?.profile_picture || 'https://via.placeholder.com/128'}
                  alt={user?.full_name || 'Profile'}
                  className="w-32 h-32 rounded-full object-cover border-4 border-gray-200 shadow-lg"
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
              </div>

              {/* Profile Info */}
              <div className="flex-1 text-center lg:text-left">
                <div className="flex flex-col lg:flex-row lg:items-center space-y-2 lg:space-y-0 lg:space-x-4 mb-4">
                  <h1 className="text-xl lg:text-2xl font-light text-gray-900">{user?.username}</h1>
                  {user?.is_verified && (
                    <div className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                      <span>✓ Verified</span>
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="flex justify-center lg:justify-start space-x-8 mb-4">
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
                    <p className="text-gray-700 whitespace-pre-wrap text-sm lg:text-base">{user.bio}</p>
                  )}
                </div>

                {/* Profile Details */}
                <div className="space-y-2 text-sm text-gray-600">
                  {user?.location && (
                    <div className="flex items-center justify-center lg:justify-start space-x-2">
                      <MapPin className="w-4 h-4" />
                      <span>{user.location}</span>
                    </div>
                  )}
                  {user?.website && (
                    <div className="flex items-center justify-center lg:justify-start space-x-2">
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
                  <div className="flex items-center justify-center lg:justify-start space-x-2">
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

      {/* Image Cropper Modal */}
      {showImageCropper && selectedImage && (
        <ImageCropper
          image={selectedImage}
          onCrop={handleCropAndUpload}
          onCancel={handleCancelCrop}
          aspectRatio={1}
          cropShape="circle"
          title="Crop Profile Picture"
          isUploading={isUploading}
        />
      )}
    </div>
  );
};

export default Profile;

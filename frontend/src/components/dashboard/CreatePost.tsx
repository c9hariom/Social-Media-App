import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Plus, Image, MapPin, Users, Music, Video, Globe, X, Upload, Eye } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { apiService } from '../../services/api';
import { toast } from 'react-hot-toast';
import { CreatePostForm } from '../../types';

const CreatePost: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedMedia, setUploadedMedia] = useState<{ url: string; type: string; originalUrl?: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);
  const [pendingImageBlob, setPendingImageBlob] = useState<Blob | null>(null);
  const { user } = useAuthStore();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreatePostForm>({
    defaultValues: {
      content: '',
      location: '',
      is_public: true,
    },
  });

  // Separate state for tags
  const [tags, setTags] = useState<string[]>([]);

  const handleMediaUpload = async (files: FileList) => {
    if (files.length === 0) return;

    const file = files[0]; // Only handle one file for now
    
    // Validate file type
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      toast.error('Please select a valid image or video file');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size should be less than 10MB');
      return;
    }

    // Store the file for later upload
    setPendingImageBlob(file);
    
    // Create preview URL
    const previewUrl = URL.createObjectURL(file);
    setUploadedMedia({ 
      url: previewUrl, 
      type: file.type.startsWith('image/') ? 'image' : 'video',
      originalUrl: previewUrl
    });
    setValue('media_type', file.type.startsWith('image/') ? 'image' : 'video');
  };

  const uploadMedia = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await apiService.uploadMedia(formData);
      setUploadedMedia({ 
        url: response.url, 
        type: response.media_type,
        originalUrl: uploadedMedia?.originalUrl
      });
      setValue('media_url', response.url);
      setValue('media_type', response.media_type);
      
      toast.success('Media uploaded successfully!');
    } catch (error: any) {
      toast.error('Failed to upload media');
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const removeMedia = () => {
    setUploadedMedia(null);
    setPendingImageBlob(null);
    setValue('media_url', undefined);
    setValue('media_type', undefined);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    handleMediaUpload(files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const onSubmit = async (data: CreatePostForm) => {
    if (!data.content.trim()) {
      toast.error('Please enter some content');
      return;
    }

    setIsSubmitting(true);
    try {
      // Upload pending media if exists
      let mediaUrl = '';
      let mediaType = '';
      
      if (pendingImageBlob) {
        setIsUploading(true);
        try {
          const formData = new FormData();
          formData.append('file', pendingImageBlob, 'post-media');
          
          const response = await apiService.uploadMedia(formData);
          mediaUrl = response.url;
          mediaType = response.media_type;
          
          toast.success('Media uploaded successfully!');
        } catch (error: any) {
          toast.error('Failed to upload media');
          console.error('Upload error:', error);
          setIsSubmitting(false);
          return;
        } finally {
          setIsUploading(false);
        }
      }
      
      // Get current form values to ensure we have the latest data
      const currentValues = watch();
      
      const postData = {
        content: data.content,
        location: currentValues.location || '',
        tags: tags, // Use the separate tags state
        is_public: data.is_public,
        media_url: mediaUrl || currentValues.media_url || '',
        media_type: mediaType || currentValues.media_type || '',
      };

      await apiService.createPost(postData);
      toast.success('Post created successfully!');
      reset({
        content: '',
        location: '',
        is_public: true,
        media_url: '',
        media_type: '',
      });
      setUploadedMedia(null);
      setPendingImageBlob(null);
      setTags([]); // Reset tags
      setIsOpen(false);
      
      // Trigger feed refresh by dispatching a custom event
      window.dispatchEvent(new CustomEvent('postCreated'));
    } catch (error: any) {
      toast.error('Failed to create post');
      console.error('Create post error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const addTag = (tag: string) => {
    if (tag.trim() && !tags.includes(tag.trim())) {
      setTags([...tags, tag.trim()]);
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const input = e.currentTarget;
      const tag = input.value.trim();
      if (tag) {
        addTag(tag);
        input.value = '';
      }
    }
  };

  return (
    <>
      {/* Create Post Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Create Post</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* User Info */}
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold">
                    {user?.username?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{user?.full_name}</p>
                  <p className="text-sm text-gray-600">@{user?.username}</p>
                </div>
              </div>

              {/* Content */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  What's on your mind?
                </label>
                <textarea
                  {...register('content', { required: 'Content is required' })}
                  rows={4}
                  placeholder="Share your thoughts, experiences, or moments..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
                {errors.content && (
                  <p className="text-red-600 text-sm mt-1">{errors.content.message}</p>
                )}
              </div>

              {/* Tags */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tags (optional)
                </label>
                <input
                  type="text"
                  placeholder="Add tags separated by commas..."
                  onKeyDown={handleTagInput}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="ml-2 text-blue-600 hover:text-blue-800"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Location (optional)
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    {...register('location')}
                    type="text"
                    placeholder="Where are you?"
                    className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Media Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Media (optional)
                </label>
                
                {/* Upload Area */}
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors"
                >
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600 mb-2">
                    Drag and drop images or videos here, or click to browse
                  </p>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => e.target.files && handleMediaUpload(e.target.files)}
                    className="hidden"
                    id="media-upload"
                  />
                  <label
                    htmlFor="media-upload"
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                  >
                    Choose File
                  </label>
                </div>

                {/* Uploaded Media Preview */}
                {uploadedMedia && (
                  <div className="mt-4 relative">
                    {uploadedMedia.type === 'image' ? (
                      <div className="relative group">
                        <img
                          src={uploadedMedia.url}
                          alt="Uploaded media"
                          className="w-full h-48 object-cover rounded-lg cursor-pointer"
                          onClick={() => uploadedMedia.originalUrl && setShowFullImage(true)}
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center space-x-2 text-white">
                            <Eye className="w-5 h-5" />
                            <span className="text-sm font-medium">Click to view full image</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <video
                        src={uploadedMedia.url}
                        controls
                        className="w-full h-48 object-cover rounded-lg"
                      />
                    )}
                    <button
                      type="button"
                      onClick={removeMedia}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {isUploading && (
                  <div className="mt-2 text-blue-600 text-sm">
                    Uploading...
                  </div>
                )}
                {uploadedMedia && (
                  <div className="mt-2 text-green-600 text-sm">
                    ✓ {pendingImageBlob ? 'Media ready for upload' : 'Media uploaded'}: {uploadedMedia.type} file
                  </div>
                )}
              </div>

              {/* Privacy */}
              <div>
                <label className="flex items-center space-x-2">
                  <input
                    {...register('is_public')}
                    type="checkbox"
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Make this post public</span>
                </label>
              </div>

              {/* Submit Button */}
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSubmitting ? (isUploading ? 'Uploading...' : 'Creating...') : 'Create Post'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Full Image Modal */}
      {showFullImage && uploadedMedia?.originalUrl && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center p-4 z-50">
          <div className="relative max-w-4xl max-h-full">
            <button
              onClick={() => setShowFullImage(false)}
              className="absolute top-4 right-4 bg-black bg-opacity-50 text-white rounded-full p-2 hover:bg-opacity-70"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={uploadedMedia.originalUrl}
              alt="Full size image"
              className="max-w-full max-h-full object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
};

export default CreatePost;

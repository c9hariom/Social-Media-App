import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Plus, Image, MapPin, Users, Music, Video, Globe, X, Upload } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { apiService } from '../../services/api';
import { toast } from 'react-hot-toast';
import { CreatePostForm } from '../../types';

const CreatePost: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedMedia, setUploadedMedia] = useState<{ url: string; type: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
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

    setIsUploading(true);
    try {
      const file = files[0]; // Only handle one file for now
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await apiService.uploadMedia(formData);
      setUploadedMedia({ url: response.url, type: response.media_type });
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
      // Get current form values to ensure we have the latest data
      const currentValues = watch();
      
      const postData = {
        content: data.content,
        location: currentValues.location || '',
        tags: tags, // Use the separate tags state
        is_public: data.is_public,
        media_url: currentValues.media_url || '',
        media_type: currentValues.media_type || '',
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
      setTags([]); // Reset tags
      setIsOpen(false);
    } catch (error: any) {
      toast.error('Failed to create post');
      console.error('Create post error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <motion.button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110 z-50"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        <Plus className="w-6 h-6" />
      </motion.button>

      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Create Post</h2>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Content */}
                <div>
                  <textarea
                    {...register('content', { required: 'Content is required' })}
                    placeholder="What's on your mind?"
                    className="w-full h-32 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {errors.content && (
                    <p className="text-red-500 text-sm mt-1">{errors.content.message}</p>
                  )}
                </div>

                {/* Location */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Location (optional)
                  </label>
                  <input
                    {...register('location')}
                    type="text"
                    placeholder="Where are you?"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {watch('location') && (
                    <p className="text-sm text-green-600 mt-1">
                      ✓ Location set: {watch('location')}
                    </p>
                  )}
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tags (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Enter tags separated by commas"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    onChange={(e) => {
                      const tagsArray = e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag);
                      setTags(tagsArray);
                    }}
                  />
                  {tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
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
                        <img
                          src={uploadedMedia.url}
                          alt="Uploaded media"
                          className="w-full h-48 object-cover rounded-lg"
                        />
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
                      ✓ Media uploaded: {uploadedMedia.type} file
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
                    {isSubmitting ? 'Creating...' : 'Create Post'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
};

export default CreatePost;

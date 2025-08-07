import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Plus, Image, MapPin, Users, Music, Video, Globe } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { apiService } from '../../services/api';

interface CreatePostForm {
  content: string;
  activity_type: string;
  media_embed?: {
    type: string;
    url: string;
    title?: string;
    artist?: string;
    platform?: string;
  };
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
    city?: string;
    country?: string;
  };
  tagged_users: {
    user_id: string;
    username: string;
    full_name: string;
  }[];
  images: string[];
  is_public: boolean;
  mood?: string;
  tags: string[];
}

const CreatePost: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuthStore();
  
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePostForm>({
    defaultValues: {
      content: '',
      activity_type: 'thought',
      tagged_users: [],
      images: [],
      tags: [],
      is_public: true,
    },
  });

  const onSubmit = async (data: CreatePostForm) => {
    if (!user) {
      toast.error('Please login to create a post');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiService.createPost(data);
      toast.success('Post created successfully!');
      reset();
      setIsOpen(false);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to create post');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
      >
        <div className="flex items-center justify-center space-x-2">
          <Plus className="w-5 h-5" />
          <span className="font-semibold">Create New Post</span>
        </div>
      </motion.button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="bg-white rounded-xl shadow-lg p-6 mb-6"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Create New Post</h3>
        <button
          onClick={() => setIsOpen(false)}
          className="text-gray-500 hover:text-gray-700"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <textarea
            {...register('content', { required: 'Content is required' })}
            placeholder="What's on your mind?"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            rows={4}
          />
          {errors.content && (
            <p className="text-red-500 text-sm mt-1">{errors.content.message}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Image className="w-4 h-4" />
            <span className="text-sm">Photo</span>
          </button>
          
          <button
            type="button"
            className="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Video className="w-4 h-4" />
            <span className="text-sm">Video</span>
          </button>
          
          <button
            type="button"
            className="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Music className="w-4 h-4" />
            <span className="text-sm">Music</span>
          </button>
          
          <button
            type="button"
            className="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <MapPin className="w-4 h-4" />
            <span className="text-sm">Location</span>
          </button>
          
          <button
            type="button"
            className="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Users className="w-4 h-4" />
            <span className="text-sm">Tag People</span>
          </button>
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              {...register('is_public')}
              className="rounded text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-600">Make this post public</span>
          </label>
          
          <div className="flex space-x-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </div>
      </form>
    </motion.div>
  );
};

export default CreatePost;

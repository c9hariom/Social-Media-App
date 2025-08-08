import React, { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import ReactCrop, { type Crop, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

interface ImageCropperProps {
  image: string;
  onCrop: (croppedImage: Blob) => void;
  onCancel: () => void;
  aspectRatio?: number; // 1 for square, 16/9 for landscape, etc.
  cropShape?: 'square' | 'circle' | 'rectangle';
  title?: string;
  isUploading?: boolean;
}

const ImageCropper: React.FC<ImageCropperProps> = ({
  image,
  onCrop,
  onCancel,
  aspectRatio = 1,
  cropShape = 'square',
  title = 'Crop Image',
  isUploading = false,
}) => {
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const imgRef = useRef<HTMLImageElement>(null);

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    
    // Initialize crop to center with proper aspect ratio
    const cropSize = Math.min(width, height) * 0.8;
    const cropHeight = aspectRatio ? cropSize / aspectRatio : cropSize;
    
    const initialCrop: Crop = {
      unit: 'px',
      width: cropSize,
      height: cropHeight,
      x: (width - cropSize) / 2,
      y: (height - cropHeight) / 2,
    };
    
    setCrop(initialCrop);
  }, [aspectRatio]);

  const handleCropAndProcess = async () => {
    if (!imgRef.current || !completedCrop) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = imgRef.current;

    if (!ctx || !img) return;

    // Calculate the actual image dimensions considering zoom and rotation
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;
    
    // Calculate the scale factor between displayed image and natural image
    const displayWidth = img.offsetWidth;
    const displayHeight = img.offsetHeight;
    const scaleX = imgWidth / displayWidth;
    const scaleY = imgHeight / displayHeight;

    // Set canvas size to final image size (use a reasonable size for profile pictures)
    const finalSize = 300; // 300x300 for profile pictures
    canvas.width = finalSize;
    canvas.height = finalSize;

    // Calculate the actual crop coordinates on the natural image
    const actualCropX = completedCrop.x * scaleX;
    const actualCropY = completedCrop.y * scaleY;
    const actualCropWidth = completedCrop.width * scaleX;
    const actualCropHeight = completedCrop.height * scaleY;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply rotation if needed
    if (rotation !== 0) {
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-canvas.width / 2, -canvas.height / 2);
    }

    // Draw the cropped portion scaled to final size
    ctx.drawImage(
      img,
      actualCropX,
      actualCropY,
      actualCropWidth,
      actualCropHeight,
      0,
      0,
      finalSize,
      finalSize
    );

    if (rotation !== 0) {
      ctx.restore();
    }

    // Convert to blob and call onCrop
    canvas.toBlob((blob) => {
      if (blob) {
        onCrop(blob);
      }
    }, 'image/jpeg', 0.9);
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.2, 0.5));
  };

  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl shadow-2xl p-6 max-w-2xl w-full"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleRotate}
              className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
              title="Rotate"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
              disabled={zoom <= 0.5}
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-sm text-gray-600">{Math.round(zoom * 100)}%</span>
            <button
              onClick={handleZoomIn}
              className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
              disabled={zoom >= 3}
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button 
              onClick={onCancel}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="relative w-full h-96 bg-gray-100 rounded-lg overflow-hidden mb-4">
          <div className="w-full h-full flex items-center justify-center">
            <ReactCrop
              crop={crop}
              onChange={(_, percentCrop) => setCrop(percentCrop)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={aspectRatio}
              circularCrop={cropShape === 'circle'}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transformOrigin: 'center',
              }}
            >
              <img
                ref={imgRef}
                src={image}
                alt="Crop preview"
                onLoad={onImageLoad}
                style={{ maxWidth: '100%', maxHeight: '100%' }}
              />
            </ReactCrop>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            <p>• Drag to move crop area</p>
            <p>• Use corner handles to resize</p>
            <p>• Use zoom controls to adjust view</p>
            <p>• Rotate image if needed</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleCropAndProcess}
              disabled={isUploading || !completedCrop}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isUploading ? 'Processing...' : 'Crop & Save'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ImageCropper;

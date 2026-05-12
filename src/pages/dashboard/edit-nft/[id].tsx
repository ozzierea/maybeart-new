import React, { useState, useEffect, useRef, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { toast } from '@/components/ui/Toast';
import { nftService } from '@/services/api';
import { getImageUrl } from '@/lib/utils';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';
import AudioPlayer from '@/components/ui/AudioPlayer';
import {
  FiUpload, FiImage, FiX, FiCheck, FiInfo,
  FiDollarSign, FiClock, FiArrowLeft, FiMusic,
  FiZoomIn, FiRotateCw, FiCamera, FiTrash2, FiCrop,
  FiPlus
} from 'react-icons/fi';
import { MdMusicNote } from 'react-icons/md';

// Helper function to create cropped image
const createCroppedImage = async (
  imageSrc: string,
  pixelCrop: Area
): Promise<{ file: File; dataUrl: string }> => {
  const image = new window.Image();
  image.src = imageSrc;
  await new Promise((resolve) => {
    image.onload = resolve;
  });

  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not get canvas context');
  }

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas is empty'));
        return;
      }
      const file = new File([blob], 'cropped-image.jpg', { type: 'image/jpeg' });
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      resolve({ file, dataUrl });
    }, 'image/jpeg', 0.95);
  });
};

const MAX_IMAGES = 10;

const EditNFT: React.FC = () => {
  const router = useRouter();
  const { id } = router.query;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const multiFileInputRef = useRef<HTMLInputElement>(null);

  const defaultCategories = ['Digital Art', 'Painting', 'Photography', 'Illustration', 'Abstract', '3D Art', 'Music'];
  const [categories, setCategories] = useState<string[]>(defaultCategories);

  // Loading state
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    type: 'digital' as 'digital' | 'physical',
    price: '',
    listingType: 'fixed' as 'fixed' | 'auction',
    auctionDuration: '3',
    startingBid: '',
    reservePrice: '',
  });

  // ─── Single-image state (digital / music NFTs) ───
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageChanged, setImageChanged] = useState(false);
  const [originalImage, setOriginalImage] = useState<string | null>(null);

  // ─── Multi-image state (physical NFTs) ───
  // existingImageUrls: images currently saved on server
  const [existingImageUrls, setExistingImageUrls] = useState<string[]>([]);
  // keptImageUrls: subset of existingImageUrls user hasn't removed
  const [keptImageUrls, setKeptImageUrls] = useState<string[]>([]);
  // newImageFiles / newImagePreviews: freshly added files not yet on server
  const [newImageFiles, setNewImageFiles] = useState<File[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);
  const [multiImagesChanged, setMultiImagesChanged] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Music NFT state
  const [isMusic, setIsMusic] = useState(false);
  const [existingAudioUrl, setExistingAudioUrl] = useState<string | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioChanged, setAudioChanged] = useState(false);
  const [genre, setGenre] = useState('');
  const [enableRoyaltyShares, setEnableRoyaltyShares] = useState(false);
  const [pricePerShare, setPricePerShare] = useState('0.1');
  const [sharesToSell, setSharesToSell] = useState('10');
  const genreOptions = ['Hip Hop', 'R&B', 'Pop', 'Rock', 'Electronic', 'Jazz', 'Classical', 'Country', 'Latin', 'Indie', 'Lo-Fi', 'Ambient', 'Other'];

  // Image cropper state (single image only)
  const [showCropModal, setShowCropModal] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // Total images count for physical NFT
  const totalImages = keptImageUrls.length + newImageFiles.length;

  // Fetch categories
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await nftService.getCategories();
        if (data && data.length > 0) {
          setCategories(data.filter((c: string) => c !== 'All'));
        }
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      }
    };
    fetchData();
  }, []);

  // Fetch NFT
  useEffect(() => {
    if (!id || typeof id !== 'string') return;

    const fetchNFT = async () => {
      setLoading(true);
      try {
        const nft = await nftService.getById(id);
        if (!nft) {
          setNotFound(true);
          setLoading(false);
          return;
        }

        setFormData({
          title: nft.title || '',
          description: nft.description || '',
          category: nft.category || '',
          type: (nft.type as 'digital' | 'physical') || 'digital',
          price: String(nft.price || ''),
          listingType: (nft as any).listingType || 'fixed',
          auctionDuration: '3',
          startingBid: String(nft.price || ''),
          reservePrice: '',
        });

        if (nft.type === 'physical') {
          // Load multi-images for physical NFTs
          const imgs: string[] = (nft as any).images && (nft as any).images.length > 0
            ? (nft as any).images.map((img: string) => getImageUrl(img))
            : nft.image ? [getImageUrl(nft.image)] : [];
          setExistingImageUrls(imgs);
          setKeptImageUrls(imgs);
        } else {
          // Single image for digital / music
          setImagePreview(getImageUrl(nft.image));
        }

        // Music data
        if ((nft as any).isMusic) {
          setIsMusic(true);
          if ((nft as any).audioFile) {
            setExistingAudioUrl(getImageUrl((nft as any).audioFile));
          }
          if ((nft as any).musicDetails?.genre) {
            setGenre((nft as any).musicDetails.genre);
          }
          if ((nft as any).hasRoyaltyShares) {
            setEnableRoyaltyShares(true);
            if ((nft as any).royaltyShareConfig?.pricePerShare) {
              setPricePerShare(String((nft as any).royaltyShareConfig.pricePerShare));
            }
            if ((nft as any).royaltyShareConfig?.sharesAvailable) {
              setSharesToSell(String((nft as any).royaltyShareConfig.sharesAvailable));
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch NFT:', err);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    fetchNFT();
  }, [id]);

  // ─── Single image crop handlers ───
  const onCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleApplyCrop = async () => {
    if (!originalImage || !croppedAreaPixels) return;
    try {
      const { file, dataUrl } = await createCroppedImage(originalImage, croppedAreaPixels);
      setImageFile(file);
      setImagePreview(dataUrl);
      setImageChanged(true);
      setShowCropModal(false);
      toast.success('Image cropped successfully!');
    } catch (err) {
      toast.error('Failed to crop image');
    }
  };

  const handleSkipCrop = () => {
    if (originalImage) {
      setImagePreview(originalImage);
      fetch(originalImage)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], 'artwork.jpg', { type: blob.type || 'image/jpeg' });
          setImageFile(file);
          setImageChanged(true);
        });
    }
    setShowCropModal(false);
  };

  // ─── Single image upload (digital / music) ───
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please upload an image file'); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error('Image size must be less than 10MB'); return; }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      setOriginalImage(dataUrl);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      setShowCropModal(true);
    };
    reader.readAsDataURL(file);
  };

  // ─── Multi-image upload (physical NFTs) ───
  const handleMultiImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = MAX_IMAGES - totalImages;
    if (remaining <= 0) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed`);
      return;
    }

    const filesToAdd = files.slice(0, remaining);
    if (files.length > remaining) {
      toast.warning(`Only ${remaining} more image(s) can be added (max ${MAX_IMAGES})`);
    }

    const validFiles: File[] = [];
    const readers: Promise<string>[] = [];

    filesToAdd.forEach(file => {
      if (!file.type.startsWith('image/')) { toast.error(`${file.name} is not an image`); return; }
      if (file.size > 10 * 1024 * 1024) { toast.error(`${file.name} exceeds 10MB`); return; }
      validFiles.push(file);
      readers.push(new Promise(resolve => {
        const r = new FileReader();
        r.onloadend = () => resolve(r.result as string);
        r.readAsDataURL(file);
      }));
    });

    Promise.all(readers).then(previews => {
      setNewImageFiles(prev => [...prev, ...validFiles]);
      setNewImagePreviews(prev => [...prev, ...previews]);
      setMultiImagesChanged(true);
    });

    // Reset input
    if (multiFileInputRef.current) multiFileInputRef.current.value = '';
  };

  // Remove an existing image (physical)
  const removeExistingImage = (url: string) => {
    setKeptImageUrls(prev => prev.filter(u => u !== url));
    setMultiImagesChanged(true);
  };

  // Remove a newly added image (physical)
  const removeNewImage = (index: number) => {
    setNewImageFiles(prev => prev.filter((_, i) => i !== index));
    setNewImagePreviews(prev => prev.filter((_, i) => i !== index));
    if (newImageFiles.length <= 1 && keptImageUrls.length === existingImageUrls.length) {
      setMultiImagesChanged(false);
    } else {
      setMultiImagesChanged(true);
    }
  };

  // Remove all images (physical)
  const removeAllImages = () => {
    setKeptImageUrls([]);
    setNewImageFiles([]);
    setNewImagePreviews([]);
    setMultiImagesChanged(true);
    if (multiFileInputRef.current) multiFileInputRef.current.value = '';
  };

  // ─── Audio ───
  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/')) { toast.error('Please upload an audio file'); return; }
    if (file.size > 50 * 1024 * 1024) { toast.error('Audio must be under 50MB'); return; }
    setAudioFile(file);
    setAudioPreviewUrl(URL.createObjectURL(file));
    setAudioChanged(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!isMusic && !formData.category) newErrors.category = 'Please select a category';
    if (isMusic && !genre) newErrors.genre = 'Genre is required for music NFTs';

    if (formData.type === 'physical') {
      if (totalImages === 0) newErrors.image = 'Please upload at least one image';
    }

    if (formData.listingType === 'fixed') {
      if (!formData.price || parseFloat(formData.price) <= 0) {
        newErrors.price = 'Please enter a valid price';
      }
    } else {
      if (!formData.startingBid || parseFloat(formData.startingBid) <= 0) {
        newErrors.startingBid = 'Please enter a starting bid';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL!;
      const token = localStorage.getItem('maybeart_token');
      if (!token) { toast.error('Please login first'); setIsSubmitting(false); return; }

      const updateFormData = new FormData();
      updateFormData.append('title', formData.title);
      updateFormData.append('description', formData.description);
      updateFormData.append('category', isMusic ? 'Music' : formData.category);
      updateFormData.append('price', formData.listingType === 'fixed' ? formData.price : formData.startingBid);
      updateFormData.append('listingType', formData.listingType);

      if (formData.type === 'physical') {
        // Physical NFT: handle multi-image
        if (multiImagesChanged) {
          // Send kept existing image paths (server-side paths, not full URLs)
          const keptServerPaths = keptImageUrls.map(url => {
            // Convert full URL back to server path like /uploads/nfts/xxx.jpg
            const match = url.match(/\/uploads\/nfts\/.+/);
            return match ? match[0] : url;
          });
          updateFormData.append('keepImagePaths', JSON.stringify(keptServerPaths));
          // Append new files
          newImageFiles.forEach(file => {
            updateFormData.append('images', file);
          });
        }
      } else {
        // Digital / music: single image
        if (imageChanged && imageFile) {
          updateFormData.append('image', imageFile);
        }
      }

      // Music-specific
      if (isMusic) {
        updateFormData.append('genre', genre);
        if (audioChanged && audioFile) updateFormData.append('audio', audioFile);
        updateFormData.append('hasRoyaltyShares', enableRoyaltyShares.toString());
        if (enableRoyaltyShares) {
          updateFormData.append('pricePerShare', pricePerShare);
          updateFormData.append('sharesToSell', sharesToSell);
        }
      }

      const res = await fetch(`${apiUrl}/nfts/${id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: updateFormData,
      });

      if (res.ok) {
        toast.success('Artwork updated successfully!');
        router.push('/dashboard/my-nfts');
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.message || 'Failed to update artwork');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update artwork');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Edit Artwork - MaybeArt">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (notFound) {
    return (
      <DashboardLayout title="Edit Artwork - MaybeArt">
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <p className="text-gray text-lg mb-4">Artwork not found</p>
          <Button variant="primary" onClick={() => router.push('/dashboard/my-nfts')}>
            Back to My Artworks
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const isPhysical = formData.type === 'physical';

  return (
    <DashboardLayout title="Edit Artwork - MaybeArt">
      {/* Page Header */}
      <div className="mb-8">
        <button
          onClick={() => router.push('/dashboard/my-nfts')}
          className="flex items-center gap-2 text-gray hover:text-white mb-4 transition-colors"
        >
          <FiArrowLeft /> Back to My Artworks
        </button>
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Edit Artwork</h1>
        <p className="text-gray">Update your artwork details</p>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">

        {/* ─── Image Section ─── */}
        <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">
            {isPhysical ? 'Artwork Images' : 'Artwork Image'}
          </h2>

          {isPhysical ? (
            /* ── Physical NFT: multi-image grid ── */
            <div>
              {totalImages > 0 ? (
                <div className="space-y-4">
                  {/* Cover image (large) */}
                  {(() => {
                    const coverUrl = keptImageUrls[0] || newImagePreviews[0];
                    const isExisting = keptImageUrls.length > 0;
                    return (
                      <div className="relative rounded-xl overflow-hidden aspect-[4/3] max-w-sm mx-auto">
                        <Image
                          src={coverUrl}
                          alt="Cover Image"
                          fill
                          className="object-cover object-top"
                        />
                        <div className="absolute top-2 left-2 bg-primary/90 text-white text-xs px-2 py-1 rounded-full font-semibold">
                          Cover Image
                        </div>
                        {/* Delete button on cover */}
                        <button
                          onClick={() => {
                            if (isExisting) removeExistingImage(coverUrl);
                            else removeNewImage(0);
                          }}
                          className="absolute top-2 right-2 w-7 h-7 bg-red-500/90 hover:bg-red-500 text-white rounded-full flex items-center justify-center transition-colors"
                        >
                          <FiX size={14} />
                        </button>
                      </div>
                    );
                  })()}

                  {/* Thumbnails grid (all images except first) */}
                  {totalImages > 1 && (
                    <div className="grid grid-cols-4 gap-2">
                      {/* Remaining existing images */}
                      {keptImageUrls.slice(keptImageUrls.length > 0 ? 1 : 0).map((url, i) => (
                        <div key={`existing-${i}`} className="relative aspect-square rounded-lg overflow-hidden group">
                          <Image src={url} alt={`Image ${i + 2}`} fill className="object-cover object-top" />
                          <button
                            onClick={() => removeExistingImage(url)}
                            className="absolute top-1 right-1 w-6 h-6 bg-red-500/90 hover:bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <FiX size={11} />
                          </button>
                        </div>
                      ))}
                      {/* New images - skip first if no existing kept */}
                      {newImagePreviews.slice(keptImageUrls.length > 0 ? 0 : 1).map((preview, i) => {
                        const actualIndex = keptImageUrls.length > 0 ? i : i + 1;
                        return (
                          <div key={`new-${i}`} className="relative aspect-square rounded-lg overflow-hidden group">
                            <Image src={preview} alt={`New ${i + 1}`} fill className="object-cover object-top" />
                            <div className="absolute inset-0 bg-primary/20" />
                            <button
                              onClick={() => removeNewImage(actualIndex)}
                              className="absolute top-1 right-1 w-6 h-6 bg-red-500/90 hover:bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <FiX size={11} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex items-center justify-between">
                    <button
                      onClick={removeAllImages}
                      className="text-sm text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
                    >
                      <FiTrash2 size={14} /> Remove All
                    </button>
                    {totalImages < MAX_IMAGES && (
                      <button
                        onClick={() => multiFileInputRef.current?.click()}
                        className="flex items-center gap-2 px-3 py-2 bg-dark-200 hover:bg-dark-300 text-white rounded-lg text-sm transition-colors"
                      >
                        <FiPlus size={14} />
                        Add More ({totalImages}/{MAX_IMAGES})
                      </button>
                    )}
                  </div>

                  {multiImagesChanged && (
                    <p className="text-xs text-green-400 text-center">Images changed - will be updated on save</p>
                  )}
                </div>
              ) : (
                /* Empty state */
                <div
                  onClick={() => multiFileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                    errors.image ? 'border-red-500 bg-red-500/5' : 'border-dark-300 hover:border-primary/50 hover:bg-primary/5'
                  }`}
                >
                  <FiCamera className="text-4xl text-gray mx-auto mb-3" />
                  <p className="text-white font-medium mb-1">Click to upload artwork images</p>
                  <p className="text-sm text-gray">PNG, JPG, GIF up to 10MB each · up to {MAX_IMAGES} images</p>
                  {errors.image && <p className="text-red-500 text-xs mt-2">{errors.image}</p>}
                </div>
              )}

              <input
                ref={multiFileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleMultiImageUpload}
                className="hidden"
              />
            </div>
          ) : (
            /* ── Digital / Music: single image ── */
            <div>
              {imagePreview && (
                <div className="relative mb-4">
                  <div className="relative aspect-square rounded-xl overflow-hidden max-w-sm mx-auto">
                    <Image src={imagePreview} alt="Preview" fill className="object-cover object-top" />
                  </div>
                </div>
              )}

              <div className="flex justify-center gap-3">
                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                  <FiUpload /> Change Image
                </Button>
                {originalImage && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCrop({ x: 0, y: 0 });
                      setZoom(1);
                      setRotation(0);
                      setShowCropModal(true);
                    }}
                  >
                    <FiCrop /> Crop
                  </Button>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              {imageChanged && (
                <p className="text-xs text-green-400 text-center mt-2">New image selected - will be updated on save</p>
              )}
            </div>
          )}
        </div>

        {/* ─── Audio Section (Music NFTs) ─── */}
        {isMusic && (
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <MdMusicNote className="text-secondary" /> Audio File
            </h2>
            {(audioPreviewUrl || existingAudioUrl) && (
              <div className="mb-4">
                <AudioPlayer
                  src={audioPreviewUrl || existingAudioUrl || ''}
                  title={formData.title || 'Audio Preview'}
                />
              </div>
            )}
            <div className="flex justify-center gap-3">
              <Button variant="outline" onClick={() => audioInputRef.current?.click()}>
                <FiMusic /> {existingAudioUrl || audioFile ? 'Replace Audio' : 'Upload Audio'}
              </Button>
            </div>
            <input ref={audioInputRef} type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
            {audioChanged && (
              <p className="text-xs text-green-400 text-center mt-2">New audio selected - will be updated on save</p>
            )}
          </div>
        )}

        {/* ─── Details Section ─── */}
        <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Artwork Details</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray mb-2">Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter artwork title"
                className={`input-dark ${errors.title ? 'border-red-500' : ''}`}
              />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
            </div>

            <div>
              <label className="block text-sm text-gray mb-2">Description *</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe your artwork..."
                rows={4}
                className={`input-dark resize-none ${errors.description ? 'border-red-500' : ''}`}
              />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
            </div>

            {isMusic ? (
              <div>
                <label className="block text-sm text-gray mb-2">Genre *</label>
                <select
                  name="genre"
                  value={genre}
                  onChange={(e) => { setGenre(e.target.value); if (errors.genre) setErrors(prev => ({ ...prev, genre: '' })); }}
                  className={`input-dark ${errors.genre ? 'border-red-500' : ''}`}
                >
                  <option value="">Select genre</option>
                  {genreOptions.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                {errors.genre && <p className="text-red-500 text-xs mt-1">{errors.genre}</p>}
              </div>
            ) : (
              <div>
                <label className="block text-sm text-gray mb-2">Category *</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className={`input-dark ${errors.category ? 'border-red-500' : ''}`}
                >
                  <option value="">Select category</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
              </div>
            )}
          </div>
        </div>

        {/* ─── Royalty Shares (Music NFTs) ─── */}
        {isMusic && (
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Royalty Shares</h2>
                <p className="text-xs text-gray mt-1">Sell royalty rights in 10% increments</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={enableRoyaltyShares} onChange={(e) => setEnableRoyaltyShares(e.target.checked)} className="sr-only peer" />
                <div className="w-11 h-6 bg-dark-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            {enableRoyaltyShares && (
              <div className="bg-dark rounded-xl p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray mb-1">Price Per Share (SOL)</label>
                    <input type="number" value={pricePerShare} onChange={(e) => setPricePerShare(e.target.value)}
                      placeholder="0.1" step="0.01" min="0.01" className="input-dark text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray mb-1">Shares to Sell</label>
                    <select value={sharesToSell} onChange={(e) => setSharesToSell(e.target.value)} className="input-dark text-sm">
                      {[1,2,3,4,5,6,7,8,9,10].map(n => (
                        <option key={n} value={n}>{n} shares ({n * 10}%)</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── Pricing Section ─── */}
        <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Pricing</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray mb-3">Listing Type</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, listingType: 'fixed' }))}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    formData.listingType === 'fixed' ? 'border-primary bg-primary/10' : 'border-dark-200 hover:border-dark-300'
                  }`}
                >
                  <FiDollarSign className="text-xl text-primary mb-2" />
                  <p className="font-semibold text-white">Fixed Price</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, listingType: 'auction' }))}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    formData.listingType === 'auction' ? 'border-secondary bg-secondary/10' : 'border-dark-200 hover:border-dark-300'
                  }`}
                >
                  <FiClock className="text-xl text-secondary mb-2" />
                  <p className="font-semibold text-white">Auction</p>
                </button>
              </div>
            </div>

            {formData.listingType === 'fixed' ? (
              <div>
                <label className="block text-sm text-gray mb-2">Price (SOL) *</label>
                <input
                  type="number" name="price" value={formData.price} onChange={handleChange}
                  placeholder="0.00" step="0.01" min="0"
                  className={`input-dark ${errors.price ? 'border-red-500' : ''}`}
                />
                {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price}</p>}
              </div>
            ) : (
              <div>
                <label className="block text-sm text-gray mb-2">Starting Bid (SOL) *</label>
                <input
                  type="number" name="startingBid" value={formData.startingBid} onChange={handleChange}
                  placeholder="0.00" step="0.01" min="0"
                  className={`input-dark ${errors.startingBid ? 'border-red-500' : ''}`}
                />
                {errors.startingBid && <p className="text-red-500 text-xs mt-1">{errors.startingBid}</p>}
              </div>
            )}
          </div>
        </div>

        {/* ─── Action Buttons ─── */}
        <div className="flex gap-4">
          <Button variant="outline" fullWidth onClick={() => router.push('/dashboard/my-nfts')} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" fullWidth onClick={handleSubmit} loading={isSubmitting} disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* ─── Single Image Crop Modal ─── */}
      <Modal isOpen={showCropModal} onClose={() => setShowCropModal(false)} title="Crop Your Image" size="lg">
        <div className="py-2">
          <div className="relative w-full h-80 bg-dark rounded-xl overflow-hidden mb-4">
            {originalImage && (
              <Cropper
                image={originalImage}
                crop={crop}
                zoom={zoom}
                rotation={rotation}
                aspect={undefined}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onRotationChange={setRotation}
                onCropComplete={onCropComplete}
              />
            )}
          </div>

          <div className="space-y-4 mb-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-gray flex items-center gap-2"><FiZoomIn size={16} /> Zoom</label>
                <span className="text-sm text-white">{Math.round(zoom * 100)}%</span>
              </div>
              <input type="range" min={1} max={3} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full h-2 bg-dark-200 rounded-lg appearance-none cursor-pointer accent-primary" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-gray flex items-center gap-2"><FiRotateCw size={16} /> Rotation</label>
                <span className="text-sm text-white">{rotation}°</span>
              </div>
              <input type="range" min={0} max={360} step={1} value={rotation} onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full h-2 bg-dark-200 rounded-lg appearance-none cursor-pointer accent-primary" />
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={handleSkipCrop}>Skip Crop</Button>
            <Button variant="primary" fullWidth onClick={handleApplyCrop}><FiCheck /> Apply Crop</Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default EditNFT;

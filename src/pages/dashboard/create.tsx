import React, { useState, useEffect, useRef, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { toast } from '@/components/ui/Toast';
import { nftService, agreementService } from '@/services/api';
import { useWallet } from '@solana/wallet-adapter-react';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';
import AudioPlayer from '@/components/ui/AudioPlayer';
import {
  FiUpload, FiImage, FiX, FiCheck, FiInfo,
  FiDollarSign, FiTag, FiClock, FiMusic,
  FiZoomIn, FiZoomOut, FiRotateCw,
  FiShield, FiFileText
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

const CreateNFT: React.FC = () => {
  const router = useRouter();
  const wallet = useWallet();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultCategories = ['Digital Art', 'Painting', 'Photography', 'Illustration', 'Abstract', '3D Art', 'Music'];
  const [categories, setCategories] = useState<string[]>(defaultCategories);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await nftService.getCategories();
        if (data && data.length > 0) {
          setCategories(data.filter((c: string) => c !== 'All'));
        }
      } catch (err) {
        console.error('Failed to fetch categories, using defaults:', err);
      }
    };
    fetchCategories();
  }, []);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    type: 'digital' as 'digital' | 'physical',
    price: '',
    listingType: 'fixed' as 'fixed' | 'auction',
    auctionEndTime: '',
    startingBid: '',
    reservePrice: '',
  });

  // Multi-image state (up to 10 images)
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Music NFT state
  const [isMusic, setIsMusic] = useState(false);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [genre, setGenre] = useState('');
  const [enableRoyaltyShares, setEnableRoyaltyShares] = useState(false);
  const [pricePerShare, setPricePerShare] = useState('0.1');
  const [sharesToSell, setSharesToSell] = useState('10');
  const genreOptions = ['Hip Hop', 'R&B', 'Pop', 'Rock', 'Electronic', 'Jazz', 'Classical', 'Country', 'Latin', 'Indie', 'Lo-Fi', 'Ambient', 'Other'];

  // Copyright & Agreement state
  const [copyrightTransfer, setCopyrightTransfer] = useState<'license_only' | 'full_copyright'>('license_only');
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [agreementSignerName, setAgreementSignerName] = useState('');
  const [agreementSigned, setAgreementSigned] = useState(false);
  const [signingAgreement, setSigningAgreement] = useState(false);
  const [lastCreatedNftId, setLastCreatedNftId] = useState<string | null>(null);

  // Image cropper state
  const [showCropModal, setShowCropModal] = useState(false);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [cropImageIndex, setCropImageIndex] = useState<number>(0);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // Handle crop complete
  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  // Apply crop to a specific image
  const handleApplyCrop = async () => {
    if (!originalImage || !croppedAreaPixels) return;

    try {
      const { file, dataUrl } = await createCroppedImage(originalImage, croppedAreaPixels);
      setImageFiles(prev => {
        const updated = [...prev];
        updated[cropImageIndex] = file;
        return updated;
      });
      setImagePreviews(prev => {
        const updated = [...prev];
        updated[cropImageIndex] = dataUrl;
        return updated;
      });
      setShowCropModal(false);
      toast.success('Image cropped successfully!');
    } catch (err) {
      console.error('Crop error:', err);
      toast.error('Failed to crop image');
    }
  };

  // Cancel crop - use original
  const handleSkipCrop = () => {
    setShowCropModal(false);
  };

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Handle image upload (supports multiple files)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = 10 - imageFiles.length;
    if (remainingSlots <= 0) {
      toast.error('Maximum 10 images allowed');
      return;
    }

    const filesToAdd = files.slice(0, remainingSlots);
    const validFiles: File[] = [];
    const validPreviews: string[] = [];

    let processed = 0;
    filesToAdd.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image file`);
        processed++;
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 10MB limit`);
        processed++;
        return;
      }

      validFiles.push(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        validPreviews.push(reader.result as string);
        processed++;
        if (processed === filesToAdd.length) {
          setImageFiles(prev => [...prev, ...validFiles]);
          setImagePreviews(prev => [...prev, ...validPreviews]);
        }
      };
      reader.readAsDataURL(file);
    });

    // Handle case where all files were invalid
    if (validFiles.length === 0 && processed === filesToAdd.length) {
      // Nothing valid to add
    }

    // NOTE: Crop modal removed for multi-image flow
    // Users can still crop individual images by clicking edit on each

    if (errors.image) {
      setErrors(prev => ({ ...prev, image: '' }));
    }
  };

  // Remove a specific image by index
  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  // Remove all images
  const removeAllImages = () => {
    setImageFiles([]);
    setImagePreviews([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle audio upload (music NFTs)
  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/')) { toast.error('Please upload an audio file (MP3, WAV, FLAC, etc.)'); return; }
    if (file.size > 50 * 1024 * 1024) { toast.error('Audio must be under 50MB'); return; }
    setAudioFile(file);
    setAudioPreviewUrl(URL.createObjectURL(file));
    if (errors.audio) setErrors(prev => ({ ...prev, audio: '' }));
  };

  const removeAudio = () => {
    setAudioFile(null);
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioPreviewUrl(null);
  };

  // Validate current step
  const validateStep = (currentStep: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (imagePreviews.length === 0) {
        newErrors.image = 'Please upload at least one image';
      }
      if (isMusic && !audioFile) {
        newErrors.audio = 'Audio file is required for music NFTs';
      }
    }

    if (currentStep === 2) {
      if (!formData.title.trim()) {
        newErrors.title = 'Title is required';
      }
      if (!formData.description.trim()) {
        newErrors.description = 'Description is required';
      }
      if (!formData.category) {
        newErrors.category = 'Please select a category';
      }
      if (isMusic && !genre) {
        newErrors.genre = 'Genre is required for music NFTs';
      }
    }

    if (currentStep === 3) {
      if (formData.listingType === 'fixed') {
        if (!formData.price || parseFloat(formData.price) <= 0) {
          newErrors.price = 'Please enter a valid price';
        }
      } else {
        if (!formData.startingBid || parseFloat(formData.startingBid) <= 0) {
          newErrors.startingBid = 'Please enter a starting bid';
        }
        if (!formData.auctionEndTime) {
          newErrors.auctionEndTime = 'Please select an end date and time';
        } else if (new Date(formData.auctionEndTime) <= new Date()) {
          newErrors.auctionEndTime = 'End time must be in the future';
        }
      }
      if (!agreedToTerms) {
        newErrors.terms = 'You must agree to the terms';
      }
      if (isMusic && enableRoyaltyShares) {
        if (!pricePerShare || parseFloat(pricePerShare) <= 0) {
          newErrors.pricePerShare = 'Enter price per share';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle next step
  const handleNextStep = () => {
    if (validateStep(step)) {
      setStep((step + 1) as 1 | 2 | 3);
    }
  };

  // Handle previous step
  const handlePrevStep = () => {
    setStep((step - 1) as 1 | 2 | 3);
  };

  // Step 1: Validate, then show agreement modal
  const handleListClick = () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;
    if (imageFiles.length === 0) {
      toast.error('Please upload at least one image');
      return;
    }
    // Show agreement modal for seller to review and sign
    setShowAgreementModal(true);
  };

  // Step 2: After agreement is signed, submit the listing
  const handleSubmitAfterAgreement = async (nftId: string) => {
    const token = localStorage.getItem('maybeart_token');
    if (!token || !wallet.publicKey) return;

    try {
      setSigningAgreement(true);
      await agreementService.signSeller(token, {
        nftId,
        copyrightTransfer,
        signerName: agreementSignerName,
        signatureWallet: wallet.publicKey.toBase58(),
      });
      setAgreementSigned(true);
      setSigningAgreement(false);
      setShowAgreementModal(false);
      setShowSuccessModal(true);
      toast.success('Artwork listed & agreement signed successfully!');
    } catch (err: any) {
      setSigningAgreement(false);
      toast.error('Agreement signing failed: ' + (err?.message || 'Unknown error'));
    }
  };

  // F28: Single form submit - validate all at once, then create NFT + sign agreement
  const handleSubmit = async () => {
    if (!agreementSignerName.trim()) {
      toast.error('Please type your name to sign the agreement');
      return;
    }

    if (imageFiles.length === 0) {
      toast.error('Please upload at least one image');
      return;
    }

    setIsSubmitting(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL!;
      const token = localStorage.getItem('maybeart_token');

      if (!token) {
        toast.error('Please login first');
        setIsSubmitting(false);
        return;
      }

      // Create FormData with images and artwork details
      const saveFormData = new FormData();
      // Append all images under 'images' field name (backend expects array)
      imageFiles.forEach((file) => {
        saveFormData.append('images', file);
      });
      saveFormData.append('title', formData.title);
      saveFormData.append('description', formData.description);
      saveFormData.append('category', isMusic ? 'Music' : formData.category);
      saveFormData.append('type', isMusic ? 'digital' : formData.type);
      saveFormData.append('price', formData.listingType === 'fixed' ? formData.price : formData.startingBid);
      saveFormData.append('listingType', formData.listingType);
      saveFormData.append('royaltyPercent', '5');
      saveFormData.append('copyrightTransfer', copyrightTransfer);

      // Music-specific fields
      if (isMusic && audioFile) {
        saveFormData.append('audio', audioFile);
        saveFormData.append('genre', genre);
        saveFormData.append('hasRoyaltyShares', enableRoyaltyShares.toString());
        if (enableRoyaltyShares) {
          saveFormData.append('pricePerShare', pricePerShare);
          saveFormData.append('sharesToSell', sharesToSell);
        }
      }

      // Auction-specific fields
      if (formData.listingType === 'auction') {
        saveFormData.append('startingBid', formData.startingBid);
        saveFormData.append('auctionEndTime', new Date(formData.auctionEndTime).toISOString());
        if (formData.reservePrice) {
          saveFormData.append('reservePrice', formData.reservePrice);
        }
      }

      // Save artwork to backend - use /music endpoint for music NFTs
      const endpoint = isMusic ? `${apiUrl}/nfts/music` : `${apiUrl}/nfts`;
      const createRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: saveFormData,
      });

      if (createRes.ok) {
        const createData = await createRes.json();
        const nftId = createData.data?._id || createData.data?.id;
        console.log('Artwork listed:', nftId);
        setLastCreatedNftId(nftId);

        // Now sign the seller agreement
        if (nftId) {
          await handleSubmitAfterAgreement(nftId);
        } else {
          setShowAgreementModal(false);
          setShowSuccessModal(true);
          toast.success('Artwork listed successfully!');
        }
        setIsSubmitting(false);
      } else {
        const errData = await createRes.json();
        console.error('Failed to list artwork:', errData.message || errData);
        toast.error('Failed to list artwork: ' + (errData.message || 'Unknown error'));
        setIsSubmitting(false);
      }
    } catch (err: any) {
      setIsSubmitting(false);
      toast.error(err?.message || 'Failed to list artwork');
    }
  };

  return (
    <DashboardLayout title="Create NFT - MaybeArt">
      {/* Page heading shown in dashboard navbar dynamically */}

      <div className="max-w-2xl mx-auto space-y-6">
        {/* F28: Single form - Upload Section */}
        {(
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
            <h2 className="text-lg font-semibold text-white mb-6">Upload Artwork</h2>

            {/* Multi-image upload area */}
            {imagePreviews.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  errors.image ? 'border-red-500' : 'border-dark-200 hover:border-primary'
                }`}
              >
                <FiUpload className="text-4xl text-gray mx-auto mb-4" />
                <p className="text-white font-medium mb-2">Click to upload artwork images</p>
                <p className="text-sm text-gray">PNG, JPG, GIF up to 10MB each - up to 10 images</p>
                <p className="text-xs text-gray mt-1">Upload multiple photos from different angles for physical art</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Cover image (first image) - large preview */}
                <div className="relative rounded-xl overflow-hidden bg-dark-100 border border-dark-200">
                  <div className="relative w-full" style={{ paddingBottom: '60%' }}>
                    <Image
                      src={imagePreviews[0]}
                      alt="Cover image"
                      fill
                      className="object-contain"
                    />
                  </div>
                  <div className="absolute top-3 left-3">
                    <span className="px-3 py-1 bg-primary/90 text-white text-xs font-semibold rounded-full">Cover Image</span>
                  </div>
                  <div className="absolute top-3 right-3 flex gap-2">
                    <button
                      onClick={() => {
                        setOriginalImage(imagePreviews[0]);
                        setCropImageIndex(0);
                        setCrop({ x: 0, y: 0 });
                        setZoom(1);
                        setRotation(0);
                        setShowCropModal(true);
                      }}
                      className="p-2 bg-primary hover:bg-primary-dark rounded-lg text-white transition-colors"
                      title="Crop Image"
                    >
                      <FiImage size={14} />
                    </button>
                    <button
                      onClick={() => removeImage(0)}
                      className="p-2 bg-red-500 hover:bg-red-600 rounded-lg text-white transition-colors"
                      title="Remove Image"
                    >
                      <FiX size={14} />
                    </button>
                  </div>
                </div>

                {/* Additional images grid */}
                {imagePreviews.length > 1 && (
                  <div className="grid grid-cols-4 gap-3">
                    {imagePreviews.slice(1).map((preview, idx) => (
                      <div key={idx} className="relative group rounded-lg overflow-hidden bg-dark-100 border border-dark-200">
                        <div className="relative w-full" style={{ paddingBottom: '75%' }}>
                          <Image
                            src={preview}
                            alt={`Image ${idx + 2}`}
                            fill
                            className="object-cover object-top"
                          />
                        </div>
                        <div className="absolute inset-0 bg-dark/0 group-hover:bg-dark/40 transition-colors flex items-center justify-center">
                          <div className="hidden group-hover:flex gap-1">
                            <button
                              onClick={() => {
                                setOriginalImage(preview);
                                setCropImageIndex(idx + 1);
                                setCrop({ x: 0, y: 0 });
                                setZoom(1);
                                setRotation(0);
                                setShowCropModal(true);
                              }}
                              className="p-1.5 bg-primary rounded text-white"
                              title="Crop"
                            >
                              <FiImage size={12} />
                            </button>
                            <button
                              onClick={() => removeImage(idx + 1)}
                              className="p-1.5 bg-red-500 rounded text-white"
                              title="Remove"
                            >
                              <FiX size={12} />
                            </button>
                          </div>
                        </div>
                        <span className="absolute bottom-1 left-1 text-[10px] bg-dark/70 text-white px-1.5 py-0.5 rounded">
                          {idx + 2}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add more images button */}
                <div className="flex items-center gap-3">
                  {imageFiles.length < 10 && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 px-4 py-2 border border-dashed border-dark-200 rounded-lg text-sm text-gray hover:border-primary hover:text-primary transition-colors"
                    >
                      <FiUpload size={14} />
                      Add More ({imageFiles.length}/10)
                    </button>
                  )}
                  <button
                    onClick={removeAllImages}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:text-red-300 transition-colors"
                  >
                    <FiX size={14} />
                    Remove All
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
              </div>
            )}

            {errors.image && (
              <p className="text-red-500 text-sm mt-2">{errors.image}</p>
            )}

            {/* Type Selection */}
            <div className="mt-6">
              <label className="block text-sm text-gray mb-3">Artwork Type</label>
              <div className="grid grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => { setFormData(prev => ({ ...prev, type: 'digital' })); setIsMusic(false); }}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    formData.type === 'digital' && !isMusic
                      ? 'border-primary bg-primary/10'
                      : 'border-dark-200 hover:border-dark-300'
                  }`}
                >
                  <FiImage className="text-xl text-primary mb-2" />
                  <p className="font-semibold text-white">Digital NFT</p>
                  <p className="text-xs text-gray mt-1">Digital artwork only</p>
                </button>
                <button
                  type="button"
                  onClick={() => { setFormData(prev => ({ ...prev, type: 'physical' })); setIsMusic(false); }}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    formData.type === 'physical' && !isMusic
                      ? 'border-accent-gold bg-accent-gold/10'
                      : 'border-dark-200 hover:border-dark-300'
                  }`}
                >
                  <FiUpload className="text-xl text-accent-gold mb-2" />
                  <p className="font-semibold text-white">Physical + NFT</p>
                  <p className="text-xs text-gray mt-1">Ship physical artwork</p>
                </button>
                <button
                  type="button"
                  onClick={() => { setFormData(prev => ({ ...prev, type: 'digital', category: 'Music' })); setIsMusic(true); }}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    isMusic
                      ? 'border-secondary bg-secondary/10'
                      : 'border-dark-200 hover:border-dark-300'
                  }`}
                >
                  <FiMusic className="text-xl text-secondary mb-2" />
                  <p className="font-semibold text-white">Music NFT</p>
                  <p className="text-xs text-gray mt-1">Audio + cover art</p>
                </button>
              </div>
            </div>

            {/* Audio Upload (Music NFTs only) */}
            {isMusic && (
              <div className="mt-6">
                <label className="block text-sm text-gray mb-2">Audio File *</label>
                {!audioFile ? (
                  <div
                    onClick={() => audioInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                      errors.audio ? 'border-red-500' : 'border-dark-200 hover:border-secondary'
                    }`}
                  >
                    <MdMusicNote className="text-3xl text-gray mx-auto mb-2" />
                    <p className="text-white font-medium mb-1">Click to upload audio</p>
                    <p className="text-xs text-gray">MP3, WAV, FLAC up to 50MB</p>
                    <input ref={audioInputRef} type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
                  </div>
                ) : (
                  <div className="border border-dark-200 rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-secondary/20 rounded-xl flex items-center justify-center flex-shrink-0">
                        <MdMusicNote className="text-secondary text-xl" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white font-medium truncate">{audioFile.name}</p>
                        <p className="text-xs text-gray">{(audioFile.size / (1024 * 1024)).toFixed(1)} MB</p>
                      </div>
                      <button
                        onClick={removeAudio}
                        className="p-1.5 text-red-400 hover:text-red-300 transition-colors"
                      >
                        <FiX size={16} />
                      </button>
                    </div>
                    {audioPreviewUrl && <AudioPlayer src={audioPreviewUrl} compact />}
                  </div>
                )}
                {errors.audio && <p className="text-red-500 text-xs mt-1">{errors.audio}</p>}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Details */}
        {(
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
            <h2 className="text-lg font-semibold text-white mb-6">Artwork Details</h2>

            <div className="space-y-4">
              {/* Title */}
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

              {/* Description */}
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

              {/* Category (hidden for music - auto-set to Music) */}
              {!isMusic && (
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

              {/* Genre (music NFTs only) */}
              {isMusic && (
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
              )}
            </div>
          </div>
        )}

        {/* Royalty Shares (Music NFTs only) */}
        {isMusic && (
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Fractionalized Royalty Shares</h2>
                <p className="text-xs text-gray mt-1">Sell royalty rights in 10% increments (up to 100%)</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" name="enableRoyaltyShares" checked={enableRoyaltyShares} onChange={(e) => setEnableRoyaltyShares(e.target.checked)} className="sr-only peer" />
                <div className="w-11 h-6 bg-dark-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>

            {enableRoyaltyShares && (
              <div className="space-y-4">
                <div className="bg-dark rounded-xl p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray mb-1">Price Per Share (SOL) *</label>
                      <input type="number" name="pricePerShare" value={pricePerShare} onChange={(e) => setPricePerShare(e.target.value)}
                        placeholder="0.1" step="0.01" min="0.01"
                        className={`input-dark text-sm ${errors.pricePerShare ? 'border-red-500' : ''}`} />
                      <p className="text-xs text-gray mt-1">Each share = 10% royalty rights</p>
                      {errors.pricePerShare && <p className="text-red-500 text-xs mt-1">{errors.pricePerShare}</p>}
                    </div>
                    <div>
                      <label className="block text-xs text-gray mb-1">Shares to Sell</label>
                      <select name="sharesToSell" value={sharesToSell} onChange={(e) => setSharesToSell(e.target.value)} className="input-dark text-sm">
                        {[1,2,3,4,5,6,7,8,9,10].map(n => (
                          <option key={n} value={n}>{n} shares ({n * 10}%)</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="bg-primary/10 border border-primary/30 rounded-xl p-4">
                  <p className="text-sm text-primary font-semibold mb-2">Royalty Share Summary</p>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-gray">Shares Available</span><span className="text-white">{sharesToSell} x 10% = {parseInt(sharesToSell) * 10}%</span></div>
                    <div className="flex justify-between"><span className="text-gray">Price Per Share</span><span className="text-white">{pricePerShare || '0'} SOL</span></div>
                    <div className="flex justify-between"><span className="text-gray">Total If All Sold</span><span className="text-primary font-bold">{(parseFloat(pricePerShare || '0') * parseInt(sharesToSell || '0')).toFixed(4)} SOL</span></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Pricing */}
        {(
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
            <h2 className="text-lg font-semibold text-white mb-6">Pricing & Listing</h2>

            <div className="space-y-6">
              {/* Listing Type */}
              <div>
                <label className="block text-sm text-gray mb-3">Listing Type</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, listingType: 'fixed' }))}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      formData.listingType === 'fixed'
                        ? 'border-primary bg-primary/10'
                        : 'border-dark-200 hover:border-dark-300'
                    }`}
                  >
                    <FiDollarSign className="text-xl text-primary mb-2" />
                    <p className="font-semibold text-white">Fixed Price</p>
                    <p className="text-xs text-gray mt-1">Sell at set price</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, listingType: 'auction' }))}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      formData.listingType === 'auction'
                        ? 'border-secondary bg-secondary/10'
                        : 'border-dark-200 hover:border-dark-300'
                    }`}
                  >
                    <FiClock className="text-xl text-secondary mb-2" />
                    <p className="font-semibold text-white">Auction</p>
                    <p className="text-xs text-gray mt-1">Let buyers bid</p>
                  </button>
                </div>
              </div>

              {/* Fixed Price Input */}
              {formData.listingType === 'fixed' && (
                <div>
                  <label className="block text-sm text-gray mb-2">Price (SOL) *</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    className={`input-dark ${errors.price ? 'border-red-500' : ''}`}
                  />
                  {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price}</p>}
                </div>
              )}

              {/* Auction Inputs */}
              {formData.listingType === 'auction' && (
                <>
                  <div>
                    <label className="block text-sm text-gray mb-2">Starting Bid (SOL) *</label>
                    <input
                      type="number"
                      name="startingBid"
                      value={formData.startingBid}
                      onChange={handleChange}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className={`input-dark ${errors.startingBid ? 'border-red-500' : ''}`}
                    />
                    {errors.startingBid && <p className="text-red-500 text-xs mt-1">{errors.startingBid}</p>}
                  </div>
                  <div>
                    <label className="block text-sm text-gray mb-2">Reserve Price (SOL, Optional)</label>
                    <input
                      type="number"
                      name="reservePrice"
                      value={formData.reservePrice}
                      onChange={handleChange}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="input-dark"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray mb-2">Auction Duration *</label>
                    {/* Quick Duration Buttons */}
                    <div className="grid grid-cols-4 gap-2 mb-3">
                      {[
                        { label: '5 min', mins: 5 },
                        { label: '10 min', mins: 10 },
                        { label: '30 min', mins: 30 },
                        { label: '1 hour', mins: 60 },
                        { label: '6 hours', mins: 360 },
                        { label: '1 day', mins: 1440 },
                        { label: '3 days', mins: 4320 },
                        { label: '7 days', mins: 10080 },
                      ].map((opt) => (
                        <button
                          key={opt.mins}
                          type="button"
                          onClick={() => {
                            const endTime = new Date(Date.now() + opt.mins * 60000);
                            // Format as local time for datetime-local input (not UTC)
                            const local = new Date(endTime.getTime() - endTime.getTimezoneOffset() * 60000);
                            setFormData(prev => ({
                              ...prev,
                              auctionEndTime: local.toISOString().slice(0, 16),
                            }));
                          }}
                          className={`py-2 px-2 text-xs rounded-lg border transition-colors ${
                            formData.auctionEndTime &&
                            Math.abs(new Date(formData.auctionEndTime).getTime() - Date.now() - opt.mins * 60000) < 120000
                              ? 'border-primary bg-primary/20 text-primary'
                              : 'border-dark-200 bg-dark hover:bg-dark-200 text-gray hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {/* Or pick exact date/time */}
                    <label className="block text-xs text-gray mb-1">Or choose exact date & time:</label>
                    <input
                      type="datetime-local"
                      name="auctionEndTime"
                      value={formData.auctionEndTime}
                      onChange={handleChange}
                      min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                      className={`input-dark ${errors.auctionEndTime ? 'border-red-500' : ''}`}
                    />
                    {errors.auctionEndTime && <p className="text-red-500 text-xs mt-1">{errors.auctionEndTime}</p>}
                    {formData.auctionEndTime && (
                      <p className="text-xs text-primary mt-1">
                        Ends: {new Date(formData.auctionEndTime).toLocaleString()}
                      </p>
                    )}
                  </div>
                </>
              )}

              {/* Copyright Transfer Toggle */}
              <div>
                <label className="block text-sm text-gray mb-3 flex items-center gap-2">
                  <FiShield className="text-secondary" /> Copyright Transfer
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setCopyrightTransfer('license_only')}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      copyrightTransfer === 'license_only'
                        ? 'border-secondary bg-secondary/10'
                        : 'border-dark-200 hover:border-dark-300'
                    }`}
                  >
                    <FiShield className="text-xl text-secondary mb-2" />
                    <p className="font-semibold text-white text-sm">License Only</p>
                    <p className="text-xs text-gray mt-1">You retain copyright. Buyer gets a license to display the NFT.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCopyrightTransfer('full_copyright')}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      copyrightTransfer === 'full_copyright'
                        ? 'border-accent-gold bg-accent-gold/10'
                        : 'border-dark-200 hover:border-dark-300'
                    }`}
                  >
                    <FiFileText className="text-xl text-accent-gold mb-2" />
                    <p className="font-semibold text-white text-sm">Full Copyright</p>
                    <p className="text-xs text-gray mt-1">Full copyright ownership transfers to buyer on purchase.</p>
                  </button>
                </div>
                {copyrightTransfer === 'full_copyright' && (
                  <div className="mt-3 bg-accent-gold/10 border border-accent-gold/30 rounded-lg p-3">
                    <p className="text-xs text-accent-gold">
                      Warning: Selecting full copyright means you will transfer all copyright ownership to the buyer. This is irreversible after sale.
                    </p>
                  </div>
                )}
              </div>

              {/* Fee Info */}
              <div className="bg-dark rounded-xl p-4">
                <h3 className="font-medium text-white mb-3 flex items-center gap-2">
                  <FiInfo className="text-secondary" /> How It Works
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray">You Receive on Sale</span>
                    <span className="text-white">75%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Artist Grant Fund</span>
                    <span className="text-white">10%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Platform Operations</span>
                    <span className="text-white">10%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Treasury</span>
                    <span className="text-white">5%</span>
                  </div>
                  <hr className="border-dark-200 my-2" />
                  <div className="flex justify-between">
                    <span className="text-gray">Minting Fee</span>
                    <span className="text-green-500">Paid by Buyer</span>
                  </div>
                  <p className="text-xs text-gray mt-2">
                    Your artwork will be listed immediately. The NFT is minted on Solana when a buyer purchases it, and the buyer covers the minting fee.
                  </p>
                </div>
              </div>

              {/* Terms */}
              <label className={`flex items-start gap-3 cursor-pointer ${errors.terms ? 'text-red-500' : ''}`}>
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-1 w-5 h-5 rounded border-dark-200 bg-dark text-primary focus:ring-primary"
                />
                <span className="text-sm text-gray">
                  I confirm this is my original work and I have the rights to sell it.
                  I agree to the <a href="#" className="text-primary">Terms of Service</a>.
                </span>
              </label>
            </div>

            <div className="flex justify-end mt-6">
              <Button
                variant="primary"
                onClick={handleListClick}
                disabled={!agreedToTerms}
              >
                Review Agreement & List NFT
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Image Crop Modal */}
      <Modal
        isOpen={showCropModal}
        onClose={() => setShowCropModal(false)}
        title="Crop Your Image"
        size="lg"
      >
        <div className="py-2">
          {/* Cropper Container */}
          <div className="relative w-full h-80 bg-dark rounded-xl overflow-hidden mb-4">
            {originalImage && (
              <Cropper
                image={originalImage}
                crop={crop}
                zoom={zoom}
                rotation={rotation}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onRotationChange={setRotation}
                onCropComplete={onCropComplete}
              />
            )}
          </div>

          {/* Controls */}
          <div className="space-y-4 mb-6">
            {/* Zoom Control */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-gray flex items-center gap-2">
                  <FiZoomIn size={16} /> Zoom
                </label>
                <span className="text-sm text-white">{Math.round(zoom * 100)}%</span>
              </div>
              <input
                type="range"
                name="zoom"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full h-2 bg-dark-200 rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>

            {/* Rotation Control */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-gray flex items-center gap-2">
                  <FiRotateCw size={16} /> Rotation
                </label>
                <span className="text-sm text-white">{rotation}°</span>
              </div>
              <input
                type="range"
                name="rotation"
                min={0}
                max={360}
                step={1}
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full h-2 bg-dark-200 rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={handleSkipCrop}>
              Skip Crop
            </Button>
            <Button variant="primary" fullWidth onClick={handleApplyCrop}>
              <FiCheck /> Apply Crop
            </Button>
          </div>
        </div>
      </Modal>

      {/* Seller Agreement Modal */}
      <Modal
        isOpen={showAgreementModal}
        onClose={() => { if (!isSubmitting) setShowAgreementModal(false); }}
        title={isMusic ? "MAYBEART Music NFT Listing Agreement" : "MAYBEART NFT Listing Agreement"}
        size="xl"
      >
        <div className="space-y-4">
          {/* Agreement Header */}
          <div className="bg-dark rounded-xl p-4">
            <h4 className="text-sm font-semibold text-primary mb-2">MAYBEART LLC - {isMusic ? 'Music NFT Copyright & Royalty' : 'NFT Copyright Toggle & User'} Agreement</h4>
            <p className="text-xs text-gray">Please read this agreement carefully before listing your artwork.</p>
          </div>

          {/* Agreement Text */}
          <div className="bg-dark rounded-xl p-4 max-h-60 overflow-y-auto text-xs text-gray-light leading-relaxed space-y-3">
            <p className="text-white font-semibold">Plain Language Summary</p>
            <ul className="list-disc list-inside space-y-1">
              <li>NFT purchases are final and recorded permanently on the blockchain.</li>
              <li>Gas fees are non-refundable.</li>
              <li>
                {copyrightTransfer === 'full_copyright'
                  ? 'You have selected FULL COPYRIGHT TRANSFER — ownership of the copyright will move to the buyer upon sale.'
                  : 'You have selected LICENSE ONLY — you retain copyright ownership. The buyer receives a license to display and use the NFT.'
                }
              </li>
              <li>Disputes are resolved through binding arbitration, not court.</li>
              <li>MAYBEART limits its financial liability as described below.</li>
              {isMusic && enableRoyaltyShares && (
                <>
                  <li>You are selling {sharesToSell} royalty share(s) ({parseInt(sharesToSell) * 10}% of rights) at {pricePerShare} SOL each.</li>
                  <li>Each share represents 10% of the music royalty rights.</li>
                  <li>Share buyers own fractional royalty rights as recorded on-chain.</li>
                </>
              )}
            </ul>

            <p className="text-white font-semibold mt-3">
              {copyrightTransfer === 'full_copyright' ? 'Full Copyright Transfer' : 'License Only'}
            </p>
            <p>
              {copyrightTransfer === 'full_copyright'
                ? `By selecting Full Copyright Transfer, you agree that upon completion of the sale of "${formData.title}", full copyright ownership of the underlying artwork transfers to the buyer. You will relinquish all copyright claims to the work.`
                : `By selecting License Only, you retain full copyright ownership of the artwork "${formData.title}". The buyer receives a license to display, share, and use the NFT but does not own the copyright to the underlying work.`
              }
            </p>

            <p className="text-white font-semibold mt-3">Binding Arbitration & Class Action Waiver</p>
            <p>Any dispute arising from use of the MAYBEART platform or NFT transactions shall be resolved exclusively through binding arbitration administered by the American Arbitration Association (AAA) in Hays County, Texas. Users waive the right to trial by jury and agree not to participate in class actions. All claims must be brought individually.</p>

            <p className="text-white font-semibold mt-3">Limitation of Liability</p>
            <p>To the maximum extent permitted by law, MAYBEART LLC shall not be liable for indirect, incidental, consequential, or punitive damages arising from NFT transactions, blockchain activity, smart contract execution, or third-party services. Total liability shall not exceed the greater of: (A) The fees paid to MAYBEART in the disputed transaction; or (B) $1,000 USD.</p>
          </div>

          {/* Copyright Selection Summary */}
          <div className={`rounded-xl p-3 border ${
            copyrightTransfer === 'full_copyright'
              ? 'bg-accent-gold/10 border-accent-gold/30'
              : 'bg-secondary/10 border-secondary/30'
          }`}>
            <p className={`text-sm font-semibold ${copyrightTransfer === 'full_copyright' ? 'text-accent-gold' : 'text-secondary'}`}>
              {copyrightTransfer === 'full_copyright' ? 'Full Copyright Transfer Selected' : 'License Only Selected'}
            </p>
            <p className="text-xs text-gray-light mt-1">
              {copyrightTransfer === 'full_copyright'
                ? 'The buyer will own the copyright to your artwork after purchase.'
                : 'You retain copyright. Buyer gets a display/use license.'
              }
            </p>
          </div>

          {/* Signature Section */}
          <div className="bg-dark rounded-xl p-4">
            <p className="text-sm text-white font-semibold mb-3">Digital Signature</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray mb-1">Type your full name to sign *</label>
                <input
                  type="text"
                  value={agreementSignerName}
                  onChange={(e) => setAgreementSignerName(e.target.value)}
                  placeholder="Your full legal name"
                  className="w-full px-3 py-2 bg-dark-100 border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-gray mb-1">Wallet Address (auto-filled)</label>
                <p className="text-xs text-white font-mono bg-dark-100 rounded-lg px-3 py-2 border border-dark-200 break-all">
                  {wallet.publicKey?.toBase58() || 'Connect wallet'}
                </p>
              </div>
              <p className="text-xs text-gray">
                Date: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              fullWidth
              onClick={() => setShowAgreementModal(false)}
              disabled={isSubmitting || signingAgreement}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={handleSubmit}
              loading={isSubmitting || signingAgreement}
              disabled={!agreementSignerName.trim() || isSubmitting || signingAgreement || !wallet.publicKey}
            >
              {isSubmitting ? 'Listing...' : signingAgreement ? 'Signing...' : 'Sign & List NFT'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Success Modal */}
      <Modal
        isOpen={showSuccessModal}
        onClose={() => {}}
        title="Artwork Listed!"
        size="md"
      >
        <div className="text-center py-4">
          <div className="w-20 h-20 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
            <FiCheck className="text-4xl text-green-500" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Congratulations!</h3>
          <p className="text-gray mb-4">
            Your artwork <span className="text-primary font-semibold">{formData.title}</span> is now listed for sale!
          </p>
          <p className="text-sm text-gray mb-4">
            The NFT will be minted on Solana when a buyer purchases it.
          </p>

          {imagePreviews.length > 0 && (
            <div className="relative w-40 h-40 mx-auto rounded-xl overflow-hidden mb-6">
              <Image src={imagePreviews[0]} alt={formData.title} fill className="object-cover object-top" />
              {imagePreviews.length > 1 && (
                <span className="absolute bottom-2 right-2 bg-dark/80 text-white text-xs px-2 py-1 rounded-full">
                  +{imagePreviews.length - 1} more
                </span>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <Button
              variant="outline"
              fullWidth
              onClick={() => router.push('/dashboard/my-nfts')}
            >
              View My Artworks
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setShowSuccessModal(false);
                setStep(1);
                setFormData({
                  title: '',
                  description: '',
                  category: '',
                  type: 'digital',
                  price: '',
                  listingType: 'fixed',
                  auctionEndTime: '',
                  startingBid: '',
                  reservePrice: '',
                });
                setImagePreviews([]);
                setImageFiles([]);
                setAgreedToTerms(false);
                setCopyrightTransfer('license_only');
                setAgreementSignerName('');
                setAgreementSigned(false);
                setLastCreatedNftId(null);
                setIsMusic(false);
                removeAudio();
                setGenre('');
                setEnableRoyaltyShares(false);
                setPricePerShare('0.1');
                setSharesToSell('10');
              }}
            >
              Create Another
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default CreateNFT;

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Image from 'next/image';
import Link from 'next/link';
import type { NFT } from '@/data/dummyData';
import { nftService, agreementService } from '@/services/api';
import { toast } from '@/components/ui/Toast';
import { mintAndBuyNFT, payForPhysicalNFT, buildDistributionTransaction } from '@/lib/marketplace';
import { getExplorerUrl, formatSOL, connection } from '@/lib/solana';
import { royaltyShareService } from '@/services/api';
import { getImageUrl } from '@/lib/utils';
import {
  FiHeart, FiShare2, FiExternalLink, FiClock, FiUser,
  FiTag, FiEye, FiCheckCircle, FiShoppingCart, FiCheck, FiPackage, FiCopy,
  FiShield, FiFileText, FiMusic
} from 'react-icons/fi';
import { MdVerified, MdMusicNote } from 'react-icons/md';
import { IoWalletOutline } from 'react-icons/io5';
import AudioPlayer from '@/components/ui/AudioPlayer';

const NFTDetail: React.FC = () => {
  const router = useRouter();
  const { id } = router.query;
  const wallet = useWallet();
  const { setVisible: setWalletModalVisible } = useWalletModal();

  const [nft, setNft] = useState<NFT | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id && typeof id === 'string') {
      setLoading(true);
      nftService.getById(id)
        .then((data) => {
          if (data && data.id) setNft(data);
        })
        .finally(() => setLoading(false));
    }
  }, [id]);

  // State
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [viewCount, setViewCount] = useState(0);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPurchased, setIsPurchased] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [txSignature, setTxSignature] = useState<string | null>(null);
  const [mintAddress, setMintAddress] = useState<string | null>(null);
  const [buyStep, setBuyStep] = useState('');
  const [orderCreated, setOrderCreated] = useState<string | null>(null);
  const [tokenRewardInfo, setTokenRewardInfo] = useState<{ buyerTokens?: number; artistTokens?: number } | null>(null);

  // Royalty share purchase state
  const [isRoyaltyModalOpen, setIsRoyaltyModalOpen] = useState(false);
  const [royaltyShareCount, setRoyaltyShareCount] = useState(1);
  const [isRoyaltyProcessing, setIsRoyaltyProcessing] = useState(false);
  const [royaltyStep, setRoyaltyStep] = useState('');
  const [royaltyPurchased, setRoyaltyPurchased] = useState(false);
  const [royaltyTxSignature, setRoyaltyTxSignature] = useState<string | null>(null);

  // Agreement state
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [buyerSignerName, setBuyerSignerName] = useState('');
  const [buyerAgreementSigned, setBuyerAgreementSigned] = useState(false);
  const [signingBuyerAgreement, setSigningBuyerAgreement] = useState(false);

  // Image gallery state
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Shipping address state (for physical art)
  const [shippingAddress, setShippingAddress] = useState({
    fullName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
    phone: '',
  });

  // Initialize likes from backend and track views via backend
  useEffect(() => {
    if (!nft) return;
    const nftId = nft.id;

    // Likes: use backend stats + check if current user liked via likedBy array
    setLikeCount(nft.likes || 0);
    const token = localStorage.getItem('maybeart_token');
    if (token) {
      // Check if user is in likedBy array (returned from backend)
      const raw = (nft as any);
      const likedBy: string[] = raw.likedBy || [];
      const savedUser = localStorage.getItem('maybeart_user');
      if (savedUser) {
        try {
          const userId = JSON.parse(savedUser).id || JSON.parse(savedUser)._id;
          if (userId && likedBy.some((id: any) => id === userId || id?._id === userId)) {
            setIsLiked(true);
          }
        } catch { /* ignore */ }
      }
    }

    // Views: increment via backend (once per session)
    const alreadyViewed = sessionStorage.getItem(`maybeart_viewed_session_${nftId}`);
    setViewCount((nft as any).stats?.views || (nft as any).views || 0);
    if (!alreadyViewed) {
      sessionStorage.setItem(`maybeart_viewed_session_${nftId}`, 'true');
      nftService.incrementView(nftId).then((result) => {
        if (result?.views) setViewCount(result.views);
      });
    }
  }, [nft]);

  // Check if the connected wallet is the NFT creator (prevent self-buy)
  const isOwnNft = wallet.connected && wallet.publicKey && nft?.artist?.walletAddress
    ? wallet.publicKey.toBase58() === nft.artist.walletAddress
    : false;

  // Handle Like - calls backend to persist for all users
  const handleLike = async () => {
    if (!nft) return;
    const token = localStorage.getItem('maybeart_token');
    if (!token) {
      toast.error('Please connect your wallet to like NFTs');
      setWalletModalVisible(true);
      return;
    }

    // Optimistic update
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setLikeCount(prev => wasLiked ? prev - 1 : prev + 1);

    try {
      const result = await nftService.toggleLike(nft.id, token);
      if (result && typeof result.liked === 'boolean') {
        setIsLiked(result.liked);
        setLikeCount(result.likes);
      } else {
        // Revert on failure
        setIsLiked(wasLiked);
        setLikeCount(prev => wasLiked ? prev + 1 : prev - 1);
        toast.error('Failed to update like');
      }
    } catch (err) {
      // Revert on error
      setIsLiked(wasLiked);
      setLikeCount(prev => wasLiked ? prev + 1 : prev - 1);
      console.error('Like error:', err);
      toast.error('Failed to update like');
    }
  };

  // Handle Share
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied to clipboard!');
  };

  // Validate shipping address for physical art
  const isShippingValid = () => {
    if (nft?.type !== 'physical') return true;
    const { fullName, addressLine1, city, postalCode, country } = shippingAddress;
    return fullName.trim() && addressLine1.trim() && city.trim() && postalCode.trim() && country.trim();
  };

  // Handle Buy - Mint NFT on Solana + distribute payment (buyer pays all fees)
  const handleBuy = async () => {
    if (!nft) return;

    if (!agreedToTerms) {
      toast.error('Please agree to the terms first');
      return;
    }

    // Validate shipping address for physical art
    if (nft.type === 'physical' && !isShippingValid()) {
      toast.error('Please fill in all required shipping fields');
      return;
    }

    if (!wallet.connected || !wallet.publicKey) {
      toast.error('Please connect your wallet first');
      setWalletModalVisible(true);
      return;
    }

    if (isOwnNft) {
      toast.error('You cannot buy your own NFT');
      return;
    }

    setIsProcessing(true);
    setBuyStep('Preparing purchase...');

    try {
      const isPhysical = nft.type === 'physical';
      const token = localStorage.getItem('maybeart_token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL!;
      const confirmHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };

      if (isPhysical) {
        // ========== PHYSICAL ART FLOW ==========
        // Step 1: Payment only (no minting) - seller's 75% goes to escrow
        const payResult = await payForPhysicalNFT(
          wallet,
          {
            priceInSol: nft.price,
            sellerWallet: nft.artist?.walletAddress || '',
          },
          (step) => setBuyStep(step)
        );

        setTxSignature(payResult.paymentSignature);

        // Step 2: Create order (no confirm-mint needed - minting happens after delivery)
        if (token) {
          setBuyStep('Creating order...');
          try {
            const orderRes = await fetch(`${apiUrl}/orders`, {
              method: 'POST',
              headers: confirmHeaders,
              body: JSON.stringify({
                nftId: nft.id,
                shippingAddress,
                paymentMethod: 'crypto',
                paymentTransactionHash: payResult.paymentSignature,
                buyerNotes: '',
              }),
            });
            if (orderRes.ok) {
              const orderData = await orderRes.json();
              setOrderCreated(orderData.data?.orderNumber || orderData.orderNumber || 'Created');
              console.log('Order created:', orderData.data?.orderNumber);
            } else {
              const errData = await orderRes.json().catch(() => ({}));
              console.error('Order creation failed:', orderRes.status, errData);
            }
          } catch (orderErr) {
            console.error('Order creation error:', orderErr);
          }
        }

        // Capture token reward info for display
        if (payResult.tokenRewards) {
          setTokenRewardInfo({
            buyerTokens: payResult.tokenRewards.buyerReward?.tokenAmount,
            artistTokens: payResult.tokenRewards.artistReward?.tokenAmount,
          });
        }

        setIsProcessing(false);
        setIsPurchased(true);
        const physicalTokenMsg = payResult.tokenRewards?.buyerReward?.tokenAmount
          ? ` You earned ${payResult.tokenRewards.buyerReward.tokenAmount} $MAYBEART platform tokens!`
          : '';
        toast.success(`Payment successful! Your order is being processed. You can claim your NFT after delivery.${physicalTokenMsg}`);
      } else {
        // ========== DIGITAL NFT FLOW ==========
        // Mint + Pay in one flow (existing behavior)
        const imageUrl = getImageUrl(nft.image);

        // Build audio URL for music NFTs
        const isMusic = (nft as any).isMusic;
        const audioFile = (nft as any).audioFile;
        let nftAudioUrl: string | undefined;
        if (isMusic && audioFile) {
          nftAudioUrl = getImageUrl(audioFile);
        }

        const result = await mintAndBuyNFT(
          wallet,
          {
            priceInSol: nft.price,
            sellerWallet: nft.artist?.walletAddress || '',
            nftTitle: nft.title,
            nftDescription: nft.description || '',
            nftCategory: nft.category,
            nftType: 'digital',
            nftImageUrl: imageUrl,
            royaltyPercent: 5,
            useEscrow: false,
            nftAudioUrl,
            isMusic,
            musicDetails: isMusic ? (nft as any).musicDetails : undefined,
          },
          (step) => setBuyStep(step)
        );

        setTxSignature(result.paymentSignature);
        setMintAddress(result.mintAddress);

        // Save mint data to backend (retry on 429 rate-limit)
        if (token) {
          const confirmBody = JSON.stringify({
            mintAddress: result.mintAddress,
            signature: result.paymentSignature,
            buyerId: wallet.publicKey!.toBase58(),
            metadataUri: result.metadataUri,
            imageUri: (result as any).imageUri || '',
            audioUri: (result as any).audioUri || '',
          });

          let confirmed = false;
          for (let attempt = 0; attempt < 4 && !confirmed; attempt++) {
            if (attempt > 0) {
              await new Promise(r => setTimeout(r, 2000 * Math.pow(2, attempt - 1)));
            }
            try {
              const confirmRes = await fetch(`${apiUrl}/nfts/${nft.id}/confirm-mint`, {
                method: 'POST',
                headers: confirmHeaders,
                body: confirmBody,
              });
              if (confirmRes.ok) {
                confirmed = true;
              } else if (confirmRes.status !== 429) {
                console.error('Failed to save mint data to backend:', confirmRes.status);
                break;
              }
            } catch (fetchErr) {
              console.error('confirm-mint fetch error:', fetchErr);
            }
          }
          if (!confirmed) {
            console.error('confirm-mint failed after retries');
          }
        }

        // Capture token reward info for display
        if (result.tokenRewards) {
          setTokenRewardInfo({
            buyerTokens: result.tokenRewards.buyerReward?.tokenAmount,
            artistTokens: result.tokenRewards.artistReward?.tokenAmount,
          });
        }

        setIsProcessing(false);
        setIsPurchased(true);
        const digitalTokenMsg = result.tokenRewards?.buyerReward?.tokenAmount
          ? ` You earned ${result.tokenRewards.buyerReward.tokenAmount} $MAYBEART platform tokens!`
          : '';
        toast.success(`Purchase successful! NFT minted and is now in your wallet.${digitalTokenMsg}`);
      }
    } catch (err: any) {
      setIsProcessing(false);
      setBuyStep('');
      const errorMsg = err?.message || 'Transaction failed';
      if (errorMsg.includes('User rejected')) {
        toast.error('Transaction was rejected');
      } else if (errorMsg.includes('insufficient') || errorMsg.includes('Insufficient')) {
        toast.error('Insufficient SOL balance. You need the artwork price + ~0.03 SOL for minting.');
      } else {
        toast.error(errorMsg);
      }
    }
  };

  // Handle Royalty Share Purchase
  const handleBuyRoyaltyShares = async () => {
    if (!nft || !wallet.connected || !wallet.publicKey || !wallet.signTransaction) {
      toast.error('Please connect your wallet first');
      return;
    }

    const config = (nft as any).royaltyShareConfig;
    if (!config || royaltyShareCount < 1 || royaltyShareCount > config.sharesAvailable) {
      toast.error('Invalid share count');
      return;
    }

    const totalPrice = config.pricePerShare * royaltyShareCount;

    setIsRoyaltyProcessing(true);
    setRoyaltyStep('Checking balance...');

    try {
      // Check balance
      const balance = await connection.getBalance(wallet.publicKey);
      const totalLamports = Math.round(totalPrice * 1_000_000_000);
      if (balance < totalLamports + 10000) {
        throw new Error(`Insufficient balance. You need at least ${totalPrice} SOL plus gas fees.`);
      }

      // Build payment transaction (same distribution as NFT purchase)
      setRoyaltyStep('Building payment transaction...');
      const sellerWallet = nft.artist?.walletAddress || '';
      const transaction = await buildDistributionTransaction(
        wallet.publicKey,
        totalPrice,
        sellerWallet
      );

      setRoyaltyStep('Please confirm the payment in your wallet...');
      const signed = await wallet.signTransaction(transaction);
      const txSignature = await connection.sendRawTransaction(signed.serialize());

      setRoyaltyStep('Confirming transaction...');
      await connection.confirmTransaction(txSignature, 'confirmed');

      setRoyaltyTxSignature(txSignature);

      // Record the purchase on backend
      setRoyaltyStep('Recording purchase...');
      const token = localStorage.getItem('maybeart_token');
      if (token) {
        await royaltyShareService.purchase(token, {
          nftId: nft.id,
          shares: royaltyShareCount,
          txSignature,
        });
      }

      setIsRoyaltyProcessing(false);
      setRoyaltyPurchased(true);
      toast.success(`Successfully purchased ${royaltyShareCount} royalty share(s)!`);
    } catch (err: any) {
      setIsRoyaltyProcessing(false);
      setRoyaltyStep('');
      const errorMsg = err?.message || 'Transaction failed';
      if (errorMsg.includes('User rejected')) {
        toast.error('Transaction was rejected');
      } else {
        toast.error(errorMsg);
      }
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray">Loading NFT...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!nft) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <p className="text-gray">NFT not found</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={`${nft.title} - Buy NFT on MaybeArt`}
      description={`${nft.description} Created by ${nft.artist?.name || 'Unknown'}. Buy this ${nft.type} NFT for ${nft.price} ${nft.currency} on MaybeArt.`}
      type="product"
      product={{
        name: nft.title,
        price: nft.price,
        currency: nft.currency === 'SOL' ? 'USD' : nft.currency,
        image: nft.image,
        seller: nft.artist?.name || 'Unknown',
        category: nft.category,
      }}
      keywords={[nft.category, 'NFT', 'buy NFT', 'Solana NFT', nft.artist?.name || 'Unknown', nft.type === 'physical' ? 'physical art' : 'digital art', 'crypto art']}
    >
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8${isProcessing ? ' pointer-events-none opacity-60' : ''}`}>
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-8">
          <Link href="/" className="text-gray hover:text-white">Home</Link>
          <span className="text-gray">/</span>
          <Link href="/gallery" className="text-gray hover:text-white">Gallery</Link>
          <span className="text-gray">/</span>
          <span className="text-primary">{nft.title}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Left - Image Gallery */}
          <div>
            {/* Main image display */}
            <div className="relative rounded-2xl overflow-hidden bg-dark-100 border border-dark-200" style={{ paddingBottom: '75%' }}>
              <Image
                src={getImageUrl(
                  ((nft as any).images && (nft as any).images.length > 0)
                    ? (nft as any).images[selectedImageIndex] || nft.image
                    : nft.image
                )}
                alt={nft.title}
                fill
                className="object-contain"
                priority
              />

              {/* Clickable overlay - sits above Image, below buttons */}
              <div className="absolute inset-0 z-10" />

              {/* Type Badge */}
              <div className="absolute top-4 left-4 z-20 pointer-events-none flex gap-2">
                <span className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                  nft.type === 'physical'
                    ? 'bg-accent-gold/90 text-dark'
                    : 'bg-primary/90 text-white'
                }`}>
                  {nft.type === 'physical' ? '🖼️ Physical Art' : '✨ Digital NFT'}
                </span>
                {(nft as any).isMusic && (
                  <span className="px-3 py-2 rounded-lg text-sm font-semibold bg-secondary/90 text-white flex items-center gap-1">
                    <MdMusicNote /> Music
                  </span>
                )}
              </div>

              {/* Image counter */}
              {(nft as any).images && (nft as any).images.length > 1 && (
                <div className="absolute bottom-4 left-4 z-20 pointer-events-none">
                  <span className="px-3 py-1.5 bg-dark/80 backdrop-blur-sm text-white text-xs font-semibold rounded-full">
                    {selectedImageIndex + 1} / {(nft as any).images.length}
                  </span>
                </div>
              )}

              {/* Prev/Next arrows for multi-image */}
              {(nft as any).images && (nft as any).images.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelectedImageIndex(prev => prev > 0 ? prev - 1 : (nft as any).images.length - 1); }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-30 p-2 bg-dark/70 hover:bg-dark/90 backdrop-blur-sm rounded-full text-white transition-colors"
                    style={{ pointerEvents: 'auto' }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelectedImageIndex(prev => prev < (nft as any).images.length - 1 ? prev + 1 : 0); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-30 p-2 bg-dark/70 hover:bg-dark/90 backdrop-blur-sm rounded-full text-white transition-colors"
                    style={{ pointerEvents: 'auto' }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                </>
              )}

              {/* Actions - highest z-index with pointer-events-auto */}
              <div className="absolute top-4 right-4 flex gap-2 z-30" style={{ pointerEvents: 'auto' }}>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleLike(); }}
                  className={`p-3 rounded-lg backdrop-blur-sm transition-all cursor-pointer active:scale-95 ${
                    isLiked
                      ? 'bg-primary text-white shadow-lg shadow-primary/30'
                      : 'bg-dark/80 text-white hover:bg-dark'
                  }`}
                  style={{ pointerEvents: 'auto', position: 'relative', zIndex: 50 }}
                >
                  <FiHeart className={isLiked ? 'fill-current' : ''} size={20} />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleShare(); }}
                  className="p-3 rounded-lg bg-dark/80 text-white hover:bg-dark backdrop-blur-sm transition-all cursor-pointer active:scale-95"
                  style={{ pointerEvents: 'auto', position: 'relative', zIndex: 50 }}
                >
                  <FiShare2 size={20} />
                </button>
              </div>
            </div>

            {/* Image Thumbnails (when multiple images exist) */}
            {(nft as any).images && (nft as any).images.length > 1 && (
              <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
                {((nft as any).images as string[]).map((img: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                      selectedImageIndex === idx
                        ? 'border-primary ring-2 ring-primary/30'
                        : 'border-dark-200 hover:border-gray opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={getImageUrl(img)}
                      alt={`${nft.title} - view ${idx + 1}`}
                      fill
                      className="object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Stats */}
            <div className="flex items-center justify-between mt-4 px-2">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleLike}
                  className={`flex items-center gap-1 cursor-pointer transition-colors ${isLiked ? 'text-primary' : 'text-gray hover:text-primary'}`}
                >
                  <FiHeart className={isLiked ? 'fill-current' : ''} />
                  {likeCount}
                </button>
                <span className="flex items-center gap-1 text-gray">
                  <FiEye />
                  {viewCount}
                </span>
              </div>
              <span className="text-sm text-gray">
                Created {new Date(nft.createdAt).toLocaleString()}
              </span>
            </div>

            {/* Audio Player (for Music NFTs) */}
            {(nft as any).isMusic && (nft as any).audioFile && (
              <div className="mt-4">
                <AudioPlayer
                  src={getImageUrl((nft as any).audioFile)}
                  title={nft.title}
                  artist={nft.artist?.name || (nft.artist as any)?.displayName}
                />
                {(nft as any).musicDetails?.genre && (
                  <div className="flex items-center gap-2 mt-2 px-2">
                    <MdMusicNote className="text-primary text-sm" />
                    <span className="text-xs text-gray">{(nft as any).musicDetails.genre}</span>
                  </div>
                )}
              </div>
            )}

            {/* Royalty Shares Section (for Music NFTs with shares) */}
            {(nft as any).hasRoyaltyShares && (nft as any).royaltyShareConfig && (
              <div className="mt-4 bg-dark-100 rounded-xl border border-dark-200 p-4">
                <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                  <FiMusic className="text-primary" /> Royalty Shares
                </h3>

                {/* Share Progress */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray">
                      {(nft as any).royaltyShareConfig.sharesSold || 0} of {(nft as any).royaltyShareConfig.totalShares} shares sold
                    </span>
                    <span className="text-primary font-semibold">
                      {((nft as any).royaltyShareConfig.sharesSold || 0) * 10}% claimed
                    </span>
                  </div>
                  <div className="w-full h-2 bg-dark-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all"
                      style={{ width: `${(((nft as any).royaltyShareConfig.sharesSold || 0) / (nft as any).royaltyShareConfig.totalShares) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Share Info */}
                <div className="space-y-2 text-xs mb-3">
                  <div className="flex justify-between">
                    <span className="text-gray">Each share</span>
                    <span className="text-white">= {(nft as any).royaltyShareConfig.shareIncrement}% royalty rights</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Price per share</span>
                    <span className="text-white">{(nft as any).royaltyShareConfig.pricePerShare} SOL</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Available</span>
                    <span className="text-primary font-semibold">
                      {(nft as any).royaltyShareConfig.sharesAvailable} shares ({(nft as any).royaltyShareConfig.sharesAvailable * 10}%)
                    </span>
                  </div>
                </div>

                {/* Buy Shares Button */}
                {(nft as any).royaltyShareConfig.sharesAvailable > 0 && !isOwnNft && (
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => {
                      if (!wallet.connected) {
                        setWalletModalVisible(true);
                        return;
                      }
                      setRoyaltyShareCount(1);
                      setRoyaltyPurchased(false);
                      setRoyaltyTxSignature(null);
                      setRoyaltyStep('');
                      setIsRoyaltyModalOpen(true);
                    }}
                  >
                    <FiMusic /> Buy Royalty Shares
                  </Button>
                )}

                {(nft as any).royaltyShareConfig.sharesAvailable === 0 && (
                  <p className="text-xs text-center text-gray">All shares have been sold</p>
                )}
              </div>
            )}
          </div>

          {/* Right - Details */}
          <div>
            {/* Category + Sold Badge */}
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 bg-dark-100 rounded-full text-sm text-gray">
                {nft.category}
              </span>
              {(nft as any).isSold && (
                <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm flex items-center gap-1 font-semibold">
                  <FiCheck /> Sold
                </span>
              )}
              {nft.isAuction && (
                <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm flex items-center gap-1">
                  <FiClock /> Auction
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
              {nft.title}
            </h1>

            {/* Artist */}
            <Link href={`/gallery?creator=${nft.artist?.id || ''}`}>
              <div className="flex items-center gap-3 mb-6 p-3 bg-dark-100 rounded-xl hover:bg-dark-200 transition-colors cursor-pointer">
                {nft.artist?.avatar && (
                  <div className="relative w-12 h-12 rounded-full overflow-hidden">
                    <Image
                      src={getImageUrl(nft.artist.avatar)}
                      alt={nft.artist?.name || 'Artist'}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray">Created by</p>
                  <p className="font-semibold text-white flex items-center gap-1">
                    {nft.artist?.name || 'Unknown'}
                    {nft.artist?.verified && <MdVerified className="text-secondary" />}
                  </p>
                </div>
              </div>
            </Link>

            {/* Description */}
            <div className="mb-8">
              <h3 className="text-sm text-gray mb-2">Description</h3>
              <p className="text-white leading-relaxed">{nft.description}</p>
            </div>

            {/* Price Card */}
            <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-gray mb-1">
                    {nft.isAuction ? 'Current Bid' : 'Price'}
                  </p>
                  <p className="text-3xl font-bold text-white">
                    {nft.price} <span className="text-secondary">{nft.currency}</span>
                  </p>
                  <p className="text-sm text-gray">
                    ≈ ${formatSOL(nft.price * 100, 2)} USD
                  </p>
                </div>
                {nft.isAuction && (
                  <div className="text-right">
                    <p className="text-sm text-gray mb-1">Ends in</p>
                    <p className="text-xl font-semibold text-primary">2d 14h 32m</p>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                {(nft as any).isSold ? (
                  <Button variant="outline" size="lg" fullWidth disabled>
                    <FiCheck />
                    Sold Out
                  </Button>
                ) : isOwnNft ? (
                  <Link href="/dashboard/my-nfts" className="flex-1">
                    <Button variant="outline" size="lg" fullWidth>
                      <FiUser />
                      Your Listed NFT
                    </Button>
                  </Link>
                ) : wallet.connected ? (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() => setIsBuyModalOpen(true)}
                  >
                    <FiShoppingCart />
                    {nft.isAuction ? 'Place Bid' : 'Buy Now'}
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    onClick={() => setWalletModalVisible(true)}
                  >
                    <IoWalletOutline />
                    Connect Wallet
                  </Button>
                )}
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-dark-100 rounded-xl p-4">
                <p className="text-sm text-gray mb-1">Token ID</p>
                <p className="font-mono text-white">#00{nft.id}</p>
              </div>
              <div className="bg-dark-100 rounded-xl p-4">
                <p className="text-sm text-gray mb-1">Blockchain</p>
                <p className="text-white">Solana</p>
              </div>
              <div className="bg-dark-100 rounded-xl p-4">
                <p className="text-sm text-gray mb-1">Royalties</p>
                <p className="text-white">10%</p>
              </div>
              <div className="bg-dark-100 rounded-xl p-4">
                <p className="text-sm text-gray mb-1">Type</p>
                <p className="text-white capitalize">{nft.type}</p>
              </div>
            </div>

            {/* Copyright Transfer Info */}
            {(nft as any).copyrightTransfer && (
              <div className={`rounded-xl p-4 mb-8 border ${
                (nft as any).copyrightTransfer === 'full_copyright'
                  ? 'bg-accent-gold/10 border-accent-gold/30'
                  : 'bg-secondary/10 border-secondary/30'
              }`}>
                <h3 className={`font-semibold mb-1 flex items-center gap-2 ${
                  (nft as any).copyrightTransfer === 'full_copyright' ? 'text-accent-gold' : 'text-secondary'
                }`}>
                  {(nft as any).copyrightTransfer === 'full_copyright' ? <FiFileText /> : <FiShield />}
                  {(nft as any).copyrightTransfer === 'full_copyright' ? 'Full Copyright Transfer' : 'License Only'}
                </h3>
                <p className="text-sm text-gray-light">
                  {(nft as any).copyrightTransfer === 'full_copyright'
                    ? 'Purchasing this NFT transfers full copyright ownership of the artwork to you.'
                    : 'The artist retains copyright. You receive a license to display and use the NFT.'
                  }
                </p>
              </div>
            )}

            {/* Physical Art Additional Info */}
            {nft.type === 'physical' && (
              <div className="bg-accent-gold/10 border border-accent-gold/30 rounded-xl p-4 mb-8">
                <h3 className="font-semibold text-accent-gold mb-2 flex items-center gap-2">
                  <FiTag /> Physical Artwork
                </h3>
                <ul className="text-sm text-gray-light space-y-1">
                  <li>• Original artwork will be shipped to your address</li>
                  <li>• Includes certificate of authenticity</li>
                  <li>• Shipping within 7 days of payment confirmation</li>
                  <li>• Payment held in escrow until delivery</li>
                </ul>
              </div>
            )}

            {/* View on Explorer - only show after NFT is minted */}
            {(nft as any).mintAddress && (
              <a
                href={getExplorerUrl('address', (nft as any).mintAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-secondary hover:text-secondary-light transition-colors"
              >
                View on Solana Explorer <FiExternalLink />
              </a>
            )}
          </div>
        </div>

        {/* Related NFTs section - requires API integration */}
      </div>

      {/* Buy/Bid Modal */}
      <Modal
        isOpen={isBuyModalOpen}
        onClose={() => {
          setIsBuyModalOpen(false);
          setIsPurchased(false);
          setAgreedToTerms(false);
          setOrderCreated(null);
          setBuyerAgreementSigned(false);
          setBuyerSignerName('');
        }}
        title={isPurchased ? 'Purchase Complete!' : (nft.isAuction ? 'Place Bid' : 'Complete Purchase')}
        size="xl"
      >
        {isPurchased ? (
          /* Success State */
          <div className="text-center py-6">
            <div className="w-20 h-20 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
              <FiCheckCircle className="text-4xl text-green-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Congratulations!</h3>
            <p className="text-gray mb-4">
              You now own <span className="text-primary font-semibold">{nft.title}</span>
            </p>
            <div className="bg-dark-100 rounded-xl p-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden">
                  <Image src={getImageUrl(nft.image)} alt={nft.title} fill className="object-cover object-top" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-white">{nft.title}</p>
                  <p className="text-sm text-gray">by {nft.artist?.name || 'Unknown'}</p>
                </div>
              </div>
            </div>
            {mintAddress && (
              <div className="bg-dark rounded-xl p-3 mb-4 text-left">
                <p className="text-xs text-gray mb-1">NFT Mint Address</p>
                <div className="flex items-start gap-2">
                  <p className="text-xs text-white font-mono break-all flex-1">{mintAddress}</p>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(mintAddress);
                      toast.success('Mint address copied!');
                    }}
                    className="flex-shrink-0 p-1.5 rounded-lg bg-dark-100 hover:bg-dark-200 text-gray hover:text-white transition-colors"
                    title="Copy mint address"
                  >
                    <FiCopy size={14} />
                  </button>
                </div>
              </div>
            )}
            {/* Token Rewards Info */}
            {tokenRewardInfo && (tokenRewardInfo.buyerTokens || tokenRewardInfo.artistTokens) && (
              <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 mb-4 text-left">
                <p className="text-sm font-semibold text-primary mb-2">$MAYBEART Token Rewards</p>
                {tokenRewardInfo.buyerTokens ? (
                  <p className="text-xs text-gray-light">
                    You received <span className="text-white font-semibold">{tokenRewardInfo.buyerTokens} $MAYBEART</span> tokens as a purchase reward!
                  </p>
                ) : null}
                {tokenRewardInfo.artistTokens ? (
                  <p className="text-xs text-gray-light mt-1">
                    Artist received <span className="text-white font-semibold">{tokenRewardInfo.artistTokens} $MAYBEART</span> tokens (5% platform perks)
                  </p>
                ) : null}
              </div>
            )}
            {/* Escrow notice for physical art */}
            {nft.type === 'physical' && (
              <div className="bg-accent-gold/10 border border-accent-gold/30 rounded-xl p-4 mb-4 text-left">
                <p className="text-sm font-semibold text-accent-gold mb-1">Payment Held in Escrow</p>
                <p className="text-xs text-gray-light">
                  Funds are held securely until you confirm delivery of the physical artwork.
                  {orderCreated && <> Order <span className="text-white font-mono">#{orderCreated}</span> created.</>}
                </p>
                <p className="text-xs text-gray-light mt-2">
                  After confirming delivery, you can <span className="text-white font-semibold">Claim your NFT</span> from your orders dashboard.
                  The NFT will be minted directly to your wallet at that time.
                </p>
              </div>
            )}
            {txSignature && (
              <a
                href={getExplorerUrl('tx', txSignature)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-4"
              >
                View transaction on Explorer <FiExternalLink size={12} />
              </a>
            )}
            <div className="flex flex-row gap-3">
              {nft.type === 'physical' ? (
                <Link href="/dashboard/orders" className="flex-1">
                  <Button variant="primary" fullWidth>
                    View My Orders
                  </Button>
                </Link>
              ) : (
                <Link href="/dashboard/my-nfts" className="flex-1">
                  <Button variant="primary" fullWidth>
                    View My NFTs
                  </Button>
                </Link>
              )}
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setIsBuyModalOpen(false);
                  setIsPurchased(false);
                  setTxSignature(null);
                  setOrderCreated(null);
                  setBuyerAgreementSigned(false);
                  setBuyerSignerName('');
                }}
              >
                Close
              </Button>
            </div>
          </div>
        ) : (
          /* Purchase Form */
          <div>
            {/* NFT Preview */}
            <div className="flex items-center gap-4 p-4 bg-dark rounded-xl mb-6">
              <div className="relative w-20 h-20 rounded-lg overflow-hidden">
                <Image src={getImageUrl(nft.image)} alt={nft.title} fill className="object-cover object-top" />
              </div>
              <div>
                <h4 className="font-semibold text-white">{nft.title}</h4>
                <p className="text-sm text-gray">by {nft.artist?.name || 'Unknown'}</p>
                {nft.type === 'physical' && (
                  <span className="inline-block mt-1 px-2 py-0.5 bg-accent-gold/20 text-accent-gold text-xs rounded font-medium">
                    Physical Art + NFT
                  </span>
                )}
              </div>
            </div>

            {/* Shipping Address Form (Physical Art Only) */}
            {nft.type === 'physical' && (
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                  <FiTag className="text-accent-gold" /> Shipping Address
                </h4>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={shippingAddress.fullName}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, fullName: e.target.value }))}
                    className="w-full px-3 py-2 bg-dark border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Address Line 1 *"
                    value={shippingAddress.addressLine1}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, addressLine1: e.target.value }))}
                    className="w-full px-3 py-2 bg-dark border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Address Line 2 (optional)"
                    value={shippingAddress.addressLine2}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, addressLine2: e.target.value }))}
                    className="w-full px-3 py-2 bg-dark border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="City *"
                      value={shippingAddress.city}
                      onChange={(e) => setShippingAddress(prev => ({ ...prev, city: e.target.value }))}
                      className="w-full px-3 py-2 bg-dark border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="State/Province"
                      value={shippingAddress.state}
                      onChange={(e) => setShippingAddress(prev => ({ ...prev, state: e.target.value }))}
                      className="w-full px-3 py-2 bg-dark border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Postal Code *"
                      value={shippingAddress.postalCode}
                      onChange={(e) => setShippingAddress(prev => ({ ...prev, postalCode: e.target.value }))}
                      className="w-full px-3 py-2 bg-dark border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Country *"
                      value={shippingAddress.country}
                      onChange={(e) => setShippingAddress(prev => ({ ...prev, country: e.target.value }))}
                      className="w-full px-3 py-2 bg-dark border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                    />
                  </div>
                  <input
                    type="tel"
                    placeholder="Phone (optional)"
                    value={shippingAddress.phone}
                    onChange={(e) => setShippingAddress(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 bg-dark border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray">Artwork Price</span>
                <span className="text-white">{nft.price} {nft.currency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">NFT Minting Fee</span>
                <span className="text-white">~0.02 SOL</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">Network Gas Fee</span>
                <span className="text-white">~0.001 SOL</span>
              </div>
              <hr className="border-dark-200" />
              <div className="flex justify-between">
                <span className="text-white font-semibold">Total (approx)</span>
                <span className="text-xl font-bold text-primary">{formatSOL(nft.price + 0.021, 3)} {nft.currency}</span>
              </div>
              <p className="text-xs text-gray">
                {nft.type === 'physical'
                  ? 'The NFT will be minted on Solana. Payment is held in escrow until you confirm delivery of the physical artwork.'
                  : 'The NFT will be minted on Solana and sent directly to your wallet. Minting fee covers blockchain and IPFS storage costs.'
                }
              </p>
            </div>

            {/* Payment Distribution Info */}
            <div className="bg-dark rounded-xl p-4 mb-6">
              <p className="text-sm text-gray mb-2">Payment Distribution:</p>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-light">Artist</span>
                  <span className="text-white">
                    75% ({formatSOL(nft.price * 0.75, 2)} SOL)
                    {nft.type === 'physical' && <span className="text-accent-gold text-xs ml-1">(escrow)</span>}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-light">Grant Fund</span>
                  <span className="text-white">10% ({formatSOL(nft.price * 0.10, 3)} SOL)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-light">Operations</span>
                  <span className="text-white">10% ({formatSOL(nft.price * 0.10, 3)} SOL)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-light">Treasury</span>
                  <span className="text-white">5% ({formatSOL(nft.price * 0.05, 3)} SOL)</span>
                </div>
              </div>
              {/* Token Rewards Preview */}
              <hr className="border-dark-200 my-2" />
              <p className="text-xs text-primary mb-1">$MAYBEART Token Rewards:</p>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-light">You receive (gift)</span>
                  <span className="text-primary font-semibold">50 $MAYBEART</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-light">Artist receives (5% perks)</span>
                  <span className="text-primary font-semibold">{Math.floor((nft.price * 0.05) / 0.002)} $MAYBEART</span>
                </div>
              </div>
            </div>

            {/* Escrow Notice for Physical Art */}
            {nft.type === 'physical' && (
              <div className="bg-accent-gold/10 border border-accent-gold/30 rounded-xl p-3 mb-4">
                <p className="text-xs text-accent-gold font-medium mb-1">Escrow Protection</p>
                <p className="text-xs text-gray-light">
                  The artist&apos;s payment (75%) is held in escrow until you confirm delivery.
                  You can open a dispute if you encounter any issues.
                </p>
              </div>
            )}

            {/* Copyright Info */}
            {(nft as any).copyrightTransfer && (
              <div className={`rounded-xl p-3 mb-4 border ${
                (nft as any).copyrightTransfer === 'full_copyright'
                  ? 'bg-accent-gold/10 border-accent-gold/30'
                  : 'bg-secondary/10 border-secondary/30'
              }`}>
                <p className={`text-xs font-semibold flex items-center gap-1 ${
                  (nft as any).copyrightTransfer === 'full_copyright' ? 'text-accent-gold' : 'text-secondary'
                }`}>
                  {(nft as any).copyrightTransfer === 'full_copyright' ? <FiFileText /> : <FiShield />}
                  {(nft as any).copyrightTransfer === 'full_copyright' ? 'Full Copyright Transfer' : 'License Only'}
                </p>
                <p className="text-xs text-gray-light mt-1">
                  {(nft as any).copyrightTransfer === 'full_copyright'
                    ? 'You will receive full copyright ownership of this artwork upon purchase.'
                    : 'The artist retains copyright. You receive a license to display and use the NFT.'
                  }
                </p>
              </div>
            )}

            {/* Buyer Agreement Section */}
            {!buyerAgreementSigned ? (
              <div className="mb-6">
                <div className="bg-dark rounded-xl p-4 mb-3">
                  <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                    <FiFileText className="text-primary" /> Purchase Agreement
                  </h4>
                  <div className="max-h-40 overflow-y-auto text-xs text-gray-light leading-relaxed space-y-2 mb-3">
                    <p className="text-white font-semibold">MAYBEART LLC - NFT Purchase Agreement</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>NFT purchases are final and recorded permanently on the blockchain.</li>
                      <li>Gas fees are non-refundable.</li>
                      <li>
                        {(nft as any).copyrightTransfer === 'full_copyright'
                          ? 'Full copyright ownership transfers to you upon purchase completion.'
                          : 'The artist retains copyright. You receive a license to display and use the NFT.'
                        }
                      </li>
                      <li>Disputes are resolved through binding arbitration in Hays County, Texas.</li>
                      <li>MAYBEART LLC liability is limited to the greater of fees paid or $1,000 USD.</li>
                    </ul>

                    <p className="text-white font-semibold mt-2">Binding Arbitration & Class Action Waiver</p>
                    <p>Any dispute shall be resolved exclusively through binding arbitration administered by the AAA. Users waive the right to trial by jury and agree not to participate in class actions.</p>

                    <p className="text-white font-semibold mt-2">Limitation of Liability</p>
                    <p>MAYBEART LLC shall not be liable for indirect, incidental, consequential, or punitive damages. Total liability shall not exceed the greater of: (A) fees paid in the disputed transaction; or (B) $1,000 USD.</p>
                  </div>

                  {/* Signature */}
                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs text-gray mb-1">Type your full name to sign *</label>
                      <input
                        type="text"
                        name="buyerSignerName"
                        value={buyerSignerName}
                        onChange={(e) => setBuyerSignerName(e.target.value)}
                        placeholder="Your full legal name"
                        className="w-full px-3 py-2 bg-dark-100 border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                      />
                    </div>
                    <p className="text-xs text-gray">
                      Wallet: <span className="font-mono text-white">{wallet.publicKey?.toBase58()?.slice(0, 8)}...{wallet.publicKey?.toBase58()?.slice(-6)}</span>
                    </p>
                    <p className="text-xs text-gray">
                      Date: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  fullWidth
                  onClick={async () => {
                    if (!buyerSignerName.trim()) {
                      toast.error('Please type your name to sign');
                      return;
                    }
                    const token = localStorage.getItem('maybeart_token');
                    if (!token || !wallet.publicKey) {
                      toast.error('Please connect your wallet');
                      return;
                    }
                    setSigningBuyerAgreement(true);
                    try {
                      await agreementService.signBuyer(token, {
                        nftId: nft.id,
                        signerName: buyerSignerName,
                        signatureWallet: wallet.publicKey.toBase58(),
                      });
                      setBuyerAgreementSigned(true);
                      setAgreedToTerms(true);
                      toast.success('Agreement signed!');
                    } catch (err: any) {
                      toast.error('Failed to sign agreement: ' + (err?.message || 'Unknown error'));
                    } finally {
                      setSigningBuyerAgreement(false);
                    }
                  }}
                  loading={signingBuyerAgreement}
                  disabled={!buyerSignerName.trim() || signingBuyerAgreement}
                >
                  <FiFileText /> Sign Agreement to Continue
                </Button>
              </div>
            ) : (
              <>
                {/* Agreement signed confirmation */}
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 mb-4">
                  <p className="text-xs text-green-400 font-semibold flex items-center gap-1">
                    <FiCheck /> Agreement Signed
                  </p>
                  <p className="text-xs text-gray-light mt-1">
                    Signed by {buyerSignerName} on {new Date().toLocaleDateString()}
                  </p>
                </div>

                {/* Processing Step */}
                {isProcessing && buyStep && (
                  <div className="bg-dark rounded-xl p-3 mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm text-white">{buyStep}</span>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3">
                  {wallet.connected ? (
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      onClick={handleBuy}
                      loading={isProcessing}
                      disabled={!agreedToTerms || isProcessing || (nft.type === 'physical' && !isShippingValid())}
                    >
                      {isProcessing ? 'Processing...' : `Mint & Buy ${nft.price} ${nft.currency}`}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      onClick={() => setWalletModalVisible(true)}
                    >
                      <IoWalletOutline /> Connect Wallet to Buy
                    </Button>
                  )}
                </div>

                <p className="text-xs text-gray text-center mt-4">
                  Your wallet will request transaction approval
                </p>
              </>
            )}
          </div>
        )}
      </Modal>

      {/* Royalty Share Purchase Modal */}
      {(nft as any).hasRoyaltyShares && (nft as any).royaltyShareConfig && (
        <Modal
          isOpen={isRoyaltyModalOpen}
          onClose={() => {
            if (!isRoyaltyProcessing) {
              setIsRoyaltyModalOpen(false);
              setRoyaltyPurchased(false);
              setRoyaltyTxSignature(null);
              setRoyaltyStep('');
            }
          }}
          title={royaltyPurchased ? 'Shares Purchased!' : 'Buy Royalty Shares'}
          size="md"
        >
          {royaltyPurchased ? (
            /* Success State */
            <div className="text-center py-6">
              <div className="w-20 h-20 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
                <FiCheckCircle className="text-4xl text-green-500" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Congratulations!</h3>
              <p className="text-gray mb-4">
                You now own <span className="text-primary font-semibold">{royaltyShareCount} royalty share(s)</span> of{' '}
                <span className="text-white font-semibold">{nft.title}</span>
              </p>
              <div className="bg-dark-100 rounded-xl p-4 mb-4 text-left">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray">Shares Purchased</span>
                    <span className="text-white font-semibold">{royaltyShareCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Royalty Rights</span>
                    <span className="text-primary font-semibold">{royaltyShareCount * ((nft as any).royaltyShareConfig.shareIncrement || 10)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Total Paid</span>
                    <span className="text-white font-semibold">
                      {((nft as any).royaltyShareConfig.pricePerShare * royaltyShareCount).toFixed(4)} SOL
                    </span>
                  </div>
                </div>
              </div>
              {royaltyTxSignature && (
                <a
                  href={getExplorerUrl('tx', royaltyTxSignature)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-4"
                >
                  View transaction on Explorer <FiExternalLink size={12} />
                </a>
              )}
              <div className="mt-4">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => {
                    setIsRoyaltyModalOpen(false);
                    setRoyaltyPurchased(false);
                    // Refresh NFT data to update share counts
                    if (id && typeof id === 'string') {
                      nftService.getById(id).then((data) => {
                        if (data && data.id) setNft(data);
                      });
                    }
                  }}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : (
            /* Purchase Form */
            <div>
              {/* NFT Preview */}
              <div className="flex items-center gap-4 p-4 bg-dark rounded-xl mb-6">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden">
                  <Image src={getImageUrl(nft.image)} alt={nft.title} fill className="object-cover object-top" />
                </div>
                <div>
                  <h4 className="font-semibold text-white">{nft.title}</h4>
                  <p className="text-sm text-gray">by {nft.artist?.name || 'Unknown'}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 bg-secondary/20 text-secondary text-xs rounded font-medium">
                    Music NFT
                  </span>
                </div>
              </div>

              {/* Share Info */}
              <div className="bg-dark-100 rounded-xl p-4 mb-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray">Available Shares</span>
                    <span className="text-white">{(nft as any).royaltyShareConfig.sharesAvailable} of {(nft as any).royaltyShareConfig.totalShares}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Each Share</span>
                    <span className="text-white">= {(nft as any).royaltyShareConfig.shareIncrement}% royalty rights</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Price per Share</span>
                    <span className="text-white font-semibold">{(nft as any).royaltyShareConfig.pricePerShare} SOL</span>
                  </div>
                </div>
              </div>

              {/* Share Quantity Selector */}
              <div className="mb-4">
                <label className="block text-sm text-gray mb-2">Number of Shares</label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setRoyaltyShareCount(Math.max(1, royaltyShareCount - 1))}
                    disabled={royaltyShareCount <= 1 || isRoyaltyProcessing}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-dark-200 text-white hover:bg-dark-300 disabled:opacity-50 transition-colors text-lg font-bold"
                  >
                    -
                  </button>
                  <div className="flex-1 text-center">
                    <span className="text-2xl font-bold text-white">{royaltyShareCount}</span>
                    <p className="text-xs text-primary">
                      {royaltyShareCount * ((nft as any).royaltyShareConfig.shareIncrement || 10)}% royalty rights
                    </p>
                  </div>
                  <button
                    onClick={() => setRoyaltyShareCount(Math.min((nft as any).royaltyShareConfig.sharesAvailable, royaltyShareCount + 1))}
                    disabled={royaltyShareCount >= (nft as any).royaltyShareConfig.sharesAvailable || isRoyaltyProcessing}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-dark-200 text-white hover:bg-dark-300 disabled:opacity-50 transition-colors text-lg font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="bg-dark rounded-xl p-4 mb-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray">{royaltyShareCount} share(s) x {(nft as any).royaltyShareConfig.pricePerShare} SOL</span>
                    <span className="text-white">
                      {((nft as any).royaltyShareConfig.pricePerShare * royaltyShareCount).toFixed(4)} SOL
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Network Fee</span>
                    <span className="text-white">~0.001 SOL</span>
                  </div>
                  <hr className="border-dark-200" />
                  <div className="flex justify-between">
                    <span className="text-white font-semibold">Total</span>
                    <span className="text-xl font-bold text-primary">
                      {((nft as any).royaltyShareConfig.pricePerShare * royaltyShareCount).toFixed(4)} SOL
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Distribution */}
              <div className="bg-dark rounded-xl p-3 mb-4">
                <p className="text-xs text-gray mb-2">Payment Distribution:</p>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-light">Artist (75%)</span>
                    <span className="text-white">
                      {((nft as any).royaltyShareConfig.pricePerShare * royaltyShareCount * 0.75).toFixed(4)} SOL
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-light">Grant Fund (10%)</span>
                    <span className="text-white">
                      {((nft as any).royaltyShareConfig.pricePerShare * royaltyShareCount * 0.10).toFixed(4)} SOL
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-light">Operations (10%)</span>
                    <span className="text-white">
                      {((nft as any).royaltyShareConfig.pricePerShare * royaltyShareCount * 0.10).toFixed(4)} SOL
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-light">Treasury (5%)</span>
                    <span className="text-white">
                      {((nft as any).royaltyShareConfig.pricePerShare * royaltyShareCount * 0.05).toFixed(4)} SOL
                    </span>
                  </div>
                </div>
              </div>

              {/* Processing Step */}
              {isRoyaltyProcessing && royaltyStep && (
                <div className="bg-dark rounded-xl p-3 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm text-white">{royaltyStep}</span>
                  </div>
                </div>
              )}

              {/* Buy Button */}
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                onClick={handleBuyRoyaltyShares}
                loading={isRoyaltyProcessing}
                disabled={isRoyaltyProcessing}
              >
                <FiMusic /> Buy {royaltyShareCount} Share(s) for {((nft as any).royaltyShareConfig.pricePerShare * royaltyShareCount).toFixed(4)} SOL
              </Button>

              <p className="text-xs text-gray text-center mt-3">
                Your wallet will request transaction approval
              </p>
            </div>
          )}
        </Modal>
      )}
    </Layout>
  );
};

export default NFTDetail;

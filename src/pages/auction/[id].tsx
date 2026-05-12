import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Image from 'next/image';
import Link from 'next/link';
import { auctionService, bidService, agreementService } from '@/services/api';
import { toast } from '@/components/ui/Toast';
import { placeBid } from '@/lib/auction';
import { claimAuctionNFT } from '@/lib/marketplace';
import { getExplorerUrl, shortenAddress, formatSOL } from '@/lib/solana';
import {
  FiClock, FiHeart, FiShare2, FiExternalLink, FiAlertCircle,
  FiCheckCircle, FiArrowUp, FiUser, FiFileText, FiCheck
} from 'react-icons/fi';
import { MdVerified, MdGavel } from 'react-icons/md';
import { IoWalletOutline } from 'react-icons/io5';
import { getImageUrl } from '@/lib/utils';

// Countdown Timer Component
const CountdownTimer: React.FC<{ endTime: string }> = ({ endTime }) => {
  const [mounted, setMounted] = useState(false);
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    ended: false
  });

  useEffect(() => {
    setMounted(true);

    const calculateTimeLeft = () => {
      const end = new Date(endTime).getTime();
      const now = new Date().getTime();
      const diff = end - now;

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, ended: true });
        return;
      }

      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
        ended: false
      });
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  if (!mounted) {
    return (
      <div className="text-center py-4">
        <span className="text-gray">Loading...</span>
      </div>
    );
  }

  if (timeLeft.ended) {
    return (
      <div className="text-center py-4">
        <span className="text-xl font-bold text-red-500">Auction Ended</span>
        <p className="text-xs text-gray mt-1">This auction is no longer accepting bids</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-3">
      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-dark rounded-xl flex flex-col items-center justify-center border border-dark-200">
        <span className="text-lg sm:text-2xl font-bold text-white">{timeLeft.days.toString().padStart(2, '0')}</span>
        <span className="text-[10px] sm:text-xs text-gray">Days</span>
      </div>
      <span className="text-lg sm:text-2xl text-gray">:</span>
      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-dark rounded-xl flex flex-col items-center justify-center border border-dark-200">
        <span className="text-lg sm:text-2xl font-bold text-white">{timeLeft.hours.toString().padStart(2, '0')}</span>
        <span className="text-[10px] sm:text-xs text-gray">Hours</span>
      </div>
      <span className="text-lg sm:text-2xl text-gray">:</span>
      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-dark rounded-xl flex flex-col items-center justify-center border border-dark-200">
        <span className="text-lg sm:text-2xl font-bold text-white">{timeLeft.minutes.toString().padStart(2, '0')}</span>
        <span className="text-[10px] sm:text-xs text-gray">Minutes</span>
      </div>
      <span className="text-lg sm:text-2xl text-gray">:</span>
      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-dark rounded-xl flex flex-col items-center justify-center border border-primary">
        <span className="text-lg sm:text-2xl font-bold text-primary">{timeLeft.seconds.toString().padStart(2, '0')}</span>
        <span className="text-[10px] sm:text-xs text-gray">Seconds</span>
      </div>
    </div>
  );
};

const AuctionDetail: React.FC = () => {
  const router = useRouter();
  const { id } = router.query;
  const wallet = useWallet();
  const { setVisible: setWalletModalVisible } = useWalletModal();

  const [auction, setAuction] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Bid state
  const [currentBid, setCurrentBid] = useState(0);
  const [bidHistory, setBidHistory] = useState<any[]>([]);
  const [userBid, setUserBid] = useState<number | null>(null);
  const [isWinning, setIsWinning] = useState(false);

  // UI state
  const [isLiked, setIsLiked] = useState(false);
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [bidAmount, setBidAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [bidPlaced, setBidPlaced] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [bidTxSignature, setBidTxSignature] = useState<string | null>(null);
  const [bidStep, setBidStep] = useState('');

  // Agreement state
  const [bidderAgreementSigned, setBidderAgreementSigned] = useState(false);
  const [bidderSignerName, setBidderSignerName] = useState('');
  const [signingBidderAgreement, setSigningBidderAgreement] = useState(false);

  // Claim NFT state (for auction winners)
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimStep, setClaimStep] = useState('');
  const [isClaimed, setIsClaimed] = useState(false);
  const [claimMintAddress, setClaimMintAddress] = useState<string | null>(null);

  // Get seller/creator info
  const sellerName = auction?.seller?.displayName || auction?.nft?.creator?.displayName || 'Unknown';
  const sellerAvatar = auction?.seller?.avatar || auction?.nft?.creator?.avatar;
  const sellerVerified = auction?.seller?.isVerified || auction?.nft?.creator?.isVerified;
  const sellerId = auction?.seller?._id || auction?.nft?.creator?._id || '';

  // Auction status checks
  const auctionStatus = auction?.status || 'active';
  const isCompleted = auctionStatus === 'completed';
  const isEnded = auctionStatus === 'ended';
  const timeExpired = auction ? new Date(auction.endTime).getTime() < Date.now() : false;
  const isLive = !isCompleted && !isEnded && !timeExpired;
  const winnerName = auction?.winner?.displayName || auction?.highestBidder?.displayName || '';
  const winnerWallet = auction?.winner?.walletAddress || auction?.highestBidder?.walletAddress || '';

  // Check if the NFT has already been minted on blockchain
  const nftAlreadyMinted = !!(auction?.nft?.mintAddress || auction?.nft?.isMinted);

  // Min bid amount (use formatSOL to avoid floating point like 0.30000000000000004)
  const minBid = formatSOL(
    currentBid > 0
      ? currentBid + (auction?.minBidIncrement || 0.01)
      : (auction?.startingPrice || 0.01)
  );

  // Fetch bid history from backend
  const fetchBidHistory = useCallback(async (auctionId: string) => {
    try {
      const bids = await bidService.getByAuction(auctionId);
      const bidArray: any[] = Array.isArray(bids) ? bids : [];
      setBidHistory(bidArray);

      // Check if current user has a bid
      if (wallet.publicKey) {
        const walletAddr = wallet.publicKey.toBase58();
        const myBid = bidArray.find((b: any) =>
          b.bidder?.walletAddress === walletAddr
        );
        if (myBid) {
          setUserBid(myBid.amount);
          setIsWinning(myBid.isHighestBid === true);
        }
      }
    } catch (err) {
      console.error('Failed to fetch bid history:', err);
    }
  }, [wallet.publicKey]);

  // Fetch auction data
  useEffect(() => {
    if (id && typeof id === 'string') {
      setLoading(true);
      auctionService.getById(id)
        .then((data: any) => {
          if (data && (data._id || data.id)) {
            setAuction(data);
            setCurrentBid(data.currentBid || 0);
            // Fetch bid history
            fetchBidHistory(data._id || data.id);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [id, fetchBidHistory]);

  // Real-time polling: refresh auction data and bids every 10 seconds
  useEffect(() => {
    if (!id || typeof id !== 'string') return;
    const interval = setInterval(async () => {
      try {
        const data = await auctionService.getById(id);
        if (data && (data._id || data.id)) {
          setAuction(data);
          setCurrentBid(data.currentBid || 0);
          fetchBidHistory(data._id || data.id);
        }
      } catch {
        // Silently fail on poll errors
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [id, fetchBidHistory]);

  // Auto-end auction when time has expired but status is still 'active'
  useEffect(() => {
    if (!auction || !timeExpired || auctionStatus !== 'active') return;

    const token = localStorage.getItem('maybeart_token');
    if (!token) return;

    const auctionId = auction._id || auction.id;
    auctionService.endAuction(auctionId, token).then((result) => {
      if (result) {
        // Refresh auction data to show winner
        auctionService.getById(auctionId).then((data: any) => {
          if (data && (data._id || data.id)) {
            setAuction(data);
            setCurrentBid(data.currentBid || 0);
          }
        });
      }
    });
  }, [auction, timeExpired, auctionStatus]);

  // Handle Like
  const handleLike = () => {
    setIsLiked(!isLiked);
    toast.success(isLiked ? 'Removed from favorites' : 'Added to favorites!');
  };

  // Handle Share
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied to clipboard!');
  };

  // Handle Bid with real wallet transaction
  const handlePlaceBid = async () => {
    if (!auction) return;

    // Prevent bidding on ended/completed auctions
    if (!isLive) {
      toast.error('This auction has ended. Bids are no longer accepted.');
      setIsBidModalOpen(false);
      return;
    }

    const amount = parseFloat(bidAmount);

    if (!bidAmount || isNaN(amount)) {
      toast.error('Please enter a valid bid amount');
      return;
    }

    if (amount < minBid) {
      toast.error(`Minimum bid is ${minBid} SOL`);
      return;
    }

    if (!agreedToTerms) {
      toast.error('Please agree to the terms first');
      return;
    }

    if (!wallet.connected || !wallet.publicKey) {
      toast.error('Please connect your wallet first');
      setWalletModalVisible(true);
      return;
    }

    setIsProcessing(true);

    try {
      const result = await placeBid(
        wallet,
        {
          auctionId: auction._id || auction.id,
          bidAmountSol: amount,
        },
        (step) => setBidStep(step)
      );

      setBidTxSignature(result.signature);

      // Update local state
      setCurrentBid(amount);
      setUserBid(amount);
      setIsWinning(true);
      setIsProcessing(false);
      setBidPlaced(true);

      // Refresh bid history from backend
      await fetchBidHistory(auction._id || auction.id);

      toast.success("Bid placed! You're now the highest bidder!");
    } catch (err: any) {
      setIsProcessing(false);
      setBidStep('');
      const errorMsg = err?.message || 'Failed to place bid';
      if (errorMsg.includes('User rejected')) {
        toast.error('Transaction was rejected');
      } else if (errorMsg.includes('Insufficient') || errorMsg.includes('insufficient')) {
        toast.error('Insufficient SOL balance');
      } else {
        toast.error(errorMsg);
      }
    }
  };

  // Reset modal state
  const closeModal = () => {
    setIsBidModalOpen(false);
    setBidPlaced(false);
    setBidAmount('');
    setAgreedToTerms(false);
    setBidderAgreementSigned(false);
    setBidderSignerName('');
  };

  // Handle Claim NFT (for auction winners - mint only, no payment)
  const handleClaimNFT = async () => {
    if (!auction || !wallet.connected || !wallet.publicKey) {
      toast.error('Please connect your wallet first');
      setWalletModalVisible(true);
      return;
    }

    setIsClaiming(true);
    setClaimStep('Preparing to mint your NFT...');

    try {
      // Build the full image URL for minting
      const imageUrl = getImageUrl(auction.nft?.image);

      const result = await claimAuctionNFT(
        wallet,
        {
          nftTitle: auction.nft?.title || 'Untitled',
          nftDescription: auction.nft?.description || '',
          nftCategory: auction.nft?.category || 'Digital Art',
          nftType: (auction.nft?.type as 'digital' | 'physical') || 'digital',
          nftImageUrl: imageUrl,
          royaltyPercent: auction.nft?.royaltyPercent || 5,
        },
        (step) => setClaimStep(step)
      );

      setClaimMintAddress(result.mintAddress);

      // Save mint data to backend
      const token = localStorage.getItem('maybeart_token');
      if (token) {
        try {
          await auctionService.claimNFT(auction._id || auction.id, token, {
            mintAddress: result.mintAddress,
            signature: result.mintAddress,
            metadataUri: result.metadataUri,
            imageUri: result.imageUri,
          });
        } catch (backendErr) {
          console.error('Backend claim update failed:', backendErr);
        }
      }

      setIsClaiming(false);
      setIsClaimed(true);
      toast.success('NFT claimed! It is now in your Phantom wallet.');
    } catch (err: any) {
      setIsClaiming(false);
      setClaimStep('');
      const errorMsg = err?.message || 'Failed to claim NFT';
      if (errorMsg.includes('User rejected')) {
        toast.error('Transaction was rejected');
      } else if (errorMsg.includes('insufficient') || errorMsg.includes('Insufficient')) {
        toast.error('Insufficient SOL balance. You need ~0.03 SOL for minting fees.');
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
            <p className="text-gray">Loading auction...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!auction) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <p className="text-gray">Auction not found</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={`${auction.nft?.title || 'Auction'} Live Auction - Bid Now on MaybeArt`}
      description={`Bid on ${auction.nft?.title} by ${sellerName}. Current bid: ${formatSOL(currentBid)} SOL. Live NFT auction on MaybeArt.`}
      type="product"
      product={{
        name: `${auction.nft?.title || 'Auction'} - Live Auction`,
        price: currentBid,
        currency: 'USD',
        image: auction.nft?.image,
        seller: sellerName,
        category: 'NFT Auction',
      }}
      keywords={['NFT auction', 'Solana auction', 'bid on NFT', 'live auction', sellerName, 'crypto art auction']}
    >
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8${isClaiming ? ' pointer-events-none opacity-60' : ''}`}>
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-8">
          <Link href="/" className="text-gray hover:text-white">Home</Link>
          <span className="text-gray">/</span>
          <Link href="/auctions" className="text-gray hover:text-white">Auctions</Link>
          <span className="text-gray">/</span>
          <span className="text-primary">{auction.nft?.title}</span>
        </nav>

        {/* User Bid Status Banner */}
        {userBid && (
          <div className={`mb-6 p-3 sm:p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
            isCompleted && isWinning
              ? 'bg-green-500/20 border border-green-500/50'
              : isCompleted && !isWinning
                ? 'bg-blue-500/20 border border-blue-500/50'
                : isWinning
                  ? 'bg-green-500/20 border border-green-500/50'
                  : 'bg-red-500/20 border border-red-500/50'
          }`}>
            <div className="flex items-center gap-3">
              {isCompleted && isWinning ? (
                <FiCheckCircle className="text-green-500 text-xl" />
              ) : isCompleted ? (
                <FiAlertCircle className="text-blue-400 text-xl" />
              ) : isWinning ? (
                <FiCheckCircle className="text-green-500 text-xl" />
              ) : (
                <FiAlertCircle className="text-red-500 text-xl" />
              )}
              <div>
                <p className={`font-semibold ${
                  isCompleted && isWinning ? 'text-green-400'
                    : isCompleted ? 'text-blue-400'
                    : isWinning ? 'text-green-400' : 'text-red-400'
                }`}>
                  {isCompleted && isWinning
                    ? "Congratulations! You won this auction!"
                    : isCompleted
                      ? "Auction ended - your bid has been refunded"
                      : (isEnded || timeExpired)
                        ? "Auction ended - your bid has been refunded"
                        : isWinning ? "You're winning!" : "You've been outbid!"}
                </p>
                <p className="text-sm text-gray">
                  Your bid: {userBid ? formatSOL(userBid) : 0} SOL {isLive && `| Current highest: ${formatSOL(currentBid)} SOL`}
                </p>
              </div>
            </div>
            {isLive && !isWinning && (
              <Button variant="primary" size="sm" onClick={() => setIsBidModalOpen(true)}>
                Bid Again
              </Button>
            )}
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6 sm:gap-12">
          {/* Left - Image */}
          <div>
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-dark-100 border border-dark-200">
              <Image
                src={getImageUrl(auction.nft?.image)}
                alt={auction.nft?.title || 'NFT'}
                fill
                className="object-cover object-top"
                priority
              />

              {/* Status Badge */}
              <div className="absolute top-4 left-4 flex items-center gap-2">
                {isCompleted ? (
                  <span className="flex items-center gap-1 px-3 py-1.5 bg-green-600 rounded-lg text-sm text-white font-semibold">
                    <FiCheckCircle size={14} />
                    SOLD
                  </span>
                ) : isLive ? (
                  <span className="flex items-center gap-1 px-3 py-1.5 bg-red-500 rounded-lg text-sm text-white font-semibold">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    LIVE AUCTION
                  </span>
                ) : (
                  <span className="flex items-center gap-1 px-3 py-1.5 bg-gray-600 rounded-lg text-sm text-white font-semibold">
                    AUCTION ENDED
                  </span>
                )}
                <span className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${
                  auction.nft?.type === 'physical'
                    ? 'bg-accent-gold text-dark'
                    : 'bg-primary text-white'
                }`}>
                  {auction.nft?.type === 'physical' ? 'Physical' : 'Digital'}
                </span>
              </div>

              {/* Actions */}
              <div className="absolute top-4 right-4 flex gap-2">
                <button
                  onClick={handleLike}
                  className={`p-3 rounded-lg backdrop-blur-sm transition-all ${
                    isLiked
                      ? 'bg-primary text-white'
                      : 'bg-dark/80 text-white hover:bg-dark'
                  }`}
                >
                  <FiHeart className={isLiked ? 'fill-current' : ''} />
                </button>
                <button
                  onClick={handleShare}
                  className="p-3 rounded-lg bg-dark/80 text-white hover:bg-dark backdrop-blur-sm"
                >
                  <FiShare2 />
                </button>
              </div>
            </div>

            {/* Description */}
            <div className="mt-4 sm:mt-6 p-4 sm:p-6 bg-dark-100 rounded-xl border border-dark-200">
              <h3 className="font-semibold text-white mb-3">Description</h3>
              <p className="text-gray-light">{auction.nft?.description || 'No description'}</p>
            </div>
          </div>

          {/* Right - Details */}
          <div>
            {/* Title & Seller */}
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
              {auction.nft?.title}
            </h1>

            <Link href={`/gallery?creator=${sellerId}`}>
              <div className="flex items-center gap-3 mb-6 p-3 bg-dark-100 rounded-xl hover:bg-dark-200 transition-colors">
                {sellerAvatar ? (
                  <div className="relative w-12 h-12 rounded-full overflow-hidden">
                    <Image
                      src={getImageUrl(sellerAvatar)}
                      alt={sellerName}
                      fill
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-full bg-dark-200 flex items-center justify-center">
                    <FiUser className="text-gray text-xl" />
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray">Seller</p>
                  <p className="font-semibold text-white flex items-center gap-1">
                    {sellerName}
                    {sellerVerified && <MdVerified className="text-secondary" />}
                  </p>
                </div>
              </div>
            </Link>

            {/* Countdown Timer / Result */}
            {isCompleted ? (
              <div className="bg-green-500/10 rounded-xl p-4 sm:p-6 border border-green-500/30 mb-6">
                <div className="text-center">
                  <FiCheckCircle className="text-green-500 text-3xl mx-auto mb-2" />
                  <p className="text-green-400 font-bold text-lg mb-1">Auction Completed!</p>
                  <p className="text-gray text-sm mb-3">
                    Won by <span className="text-white font-semibold">{winnerName || shortenAddress(winnerWallet)}</span>
                  </p>
                  <p className="text-2xl font-bold text-white">
                    {formatSOL(auction.winningBid || auction.currentBid)} <span className="text-secondary">SOL</span>
                  </p>

                  {/* Claim NFT Button for Winner (if not yet minted on blockchain) */}
                  {isWinning && !nftAlreadyMinted && !isClaimed ? (
                    <div className="mt-4">
                      {isClaiming ? (
                        <div className="bg-dark rounded-xl p-4 mb-3">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                            <span className="text-sm text-white">{claimStep}</span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-gray mb-3">
                            Mint your NFT on Solana to receive it in your wallet (~0.02 SOL gas fee)
                          </p>
                          {wallet.connected ? (
                            <button
                              onClick={handleClaimNFT}
                              className="inline-block px-6 py-3 bg-primary hover:bg-primary/80 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer"
                            >
                              Claim NFT
                            </button>
                          ) : (
                            <button
                              onClick={() => setWalletModalVisible(true)}
                              className="inline-block px-6 py-3 bg-primary hover:bg-primary/80 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer"
                            >
                              Connect Wallet to Claim
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  ) : isWinning && (isClaimed || nftAlreadyMinted) ? (
                    <div className="mt-4">
                      {claimMintAddress && (
                        <div className="bg-dark rounded-xl p-3 mb-3 text-left">
                          <p className="text-xs text-gray mb-1">NFT Mint Address</p>
                          <p className="text-xs text-white font-mono break-all">{claimMintAddress}</p>
                        </div>
                      )}
                      {(claimMintAddress || auction.nft?.mintAddress) && (
                        <a
                          href={getExplorerUrl('address', claimMintAddress || auction.nft?.mintAddress)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-3"
                        >
                          View on Solana Explorer <FiExternalLink size={12} />
                        </a>
                      )}
                      <div>
                        <Link href="/dashboard/my-nfts">
                          <span className="inline-block px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer">
                            View in My Collection
                          </span>
                        </Link>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : isEnded || timeExpired ? (
              <div className="bg-dark-100 rounded-xl p-4 sm:p-6 border border-red-500/30 mb-6">
                <div className="text-center">
                  <p className="text-red-500 font-bold text-lg mb-1">Auction Ended</p>
                  <p className="text-gray text-sm">
                    {auction.totalBids === 0
                      ? 'No bids were placed'
                      : 'Reserve price was not met'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-dark-100 rounded-xl p-4 sm:p-6 border border-dark-200 mb-6">
                <p className="text-center text-gray mb-3 sm:mb-4 text-sm sm:text-base">Auction ends in</p>
                <CountdownTimer endTime={auction.endTime} />
              </div>
            )}

            {/* Bid Info Card */}
            <div className="bg-dark-100 rounded-xl p-4 sm:p-6 border border-dark-200 mb-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-6 mb-4 sm:mb-6">
                <div>
                  <p className="text-xs sm:text-sm text-gray mb-1">{isCompleted ? 'Winning Bid' : 'Current Bid'}</p>
                  <p className="text-xl sm:text-3xl font-bold text-white">
                    {formatSOL(isCompleted ? (auction.winningBid || currentBid) : (currentBid > 0 ? currentBid : auction.startingPrice))} <span className="text-secondary text-sm sm:text-lg">SOL</span>
                  </p>
                  {!isCompleted && currentBid === 0 && <p className="text-xs text-gray">Starting price</p>}
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-gray mb-1">Reserve Price</p>
                  <p className="text-base sm:text-xl font-semibold text-gray-light">
                    {auction.reservePrice > 0 ? `${auction.reservePrice} SOL` : 'No Reserve'}
                  </p>
                  {auction.reservePrice > 0 && (
                    currentBid >= auction.reservePrice ? (
                      <span className="text-xs text-green-400">Reserve Met</span>
                    ) : (
                      <span className="text-xs text-orange-400">Reserve Not Met</span>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-6">
                <div className="bg-dark rounded-lg p-2 sm:p-3">
                  <p className="text-[10px] sm:text-xs text-gray">Starting Price</p>
                  <p className="font-semibold text-white text-xs sm:text-base">{formatSOL(auction.startingPrice)} SOL</p>
                </div>
                <div className="bg-dark rounded-lg p-2 sm:p-3">
                  <p className="text-[10px] sm:text-xs text-gray">Min Increment</p>
                  <p className="font-semibold text-white text-xs sm:text-base">{formatSOL(auction.minBidIncrement)} SOL</p>
                </div>
                <div className="bg-dark rounded-lg p-2 sm:p-3">
                  <p className="text-[10px] sm:text-xs text-gray">Total Bids</p>
                  <p className="font-semibold text-white text-xs sm:text-base">{auction.totalBids || bidHistory.length}</p>
                </div>
              </div>

              {isLive ? (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() => setIsBidModalOpen(true)}
                  >
                    <MdGavel />
                    Place Bid
                  </Button>
                  <p className="text-xs text-gray text-center mt-3">
                    Minimum bid: {minBid} SOL
                  </p>
                </>
              ) : isCompleted ? (
                <Button variant="primary" size="lg" fullWidth disabled className="opacity-60">
                  <FiCheckCircle />
                  Sold for {formatSOL(auction.winningBid || auction.currentBid)} SOL
                </Button>
              ) : (
                <Button variant="outline" size="lg" fullWidth disabled className="opacity-60">
                  Auction Ended - No Sale
                </Button>
              )}
            </div>

            {/* Bid History */}
            <div className="bg-dark-100 rounded-xl border border-dark-200">
              <div className="p-4 border-b border-dark-200">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <FiClock /> Bid History ({bidHistory.length})
                </h3>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {bidHistory.length > 0 ? (
                  <table className="w-full">
                    <thead className="sticky top-0 bg-dark-100">
                      <tr className="text-left text-xs text-gray border-b border-dark-200">
                        <th className="px-2 sm:px-4 py-2 font-medium">Bidder</th>
                        <th className="px-2 sm:px-4 py-2 font-medium">Amount</th>
                        <th className="px-2 sm:px-4 py-2 font-medium hidden sm:table-cell">Time</th>
                        <th className="px-2 sm:px-4 py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bidHistory.map((bid: any, index: number) => {
                        const bidderName = bid.bidder?.displayName
                          || (bid.bidder?.walletAddress ? shortenAddress(bid.bidder.walletAddress) : 'Anonymous');
                        const isCurrentUser = wallet.publicKey &&
                          bid.bidder?.walletAddress === wallet.publicKey.toBase58();
                        const bidTime = bid.createdAt
                          ? new Date(bid.createdAt).toLocaleString()
                          : 'Unknown';

                        return (
                          <tr
                            key={bid._id || index}
                            className={`border-b border-dark-200 last:border-0 ${
                              index === 0 ? 'bg-primary/5' : ''
                            }`}
                          >
                            <td className="px-2 sm:px-4 py-2 sm:py-3">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-7 h-7 sm:w-10 sm:h-10 bg-dark-200 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                                  {bid.bidder?.avatar ? (
                                    <Image
                                      src={getImageUrl(bid.bidder.avatar)}
                                      alt={bidderName}
                                      width={40}
                                      height={40}
                                      className="object-cover"
                                    />
                                  ) : (
                                    <FiUser className="text-gray text-xs sm:text-base" />
                                  )}
                                </div>
                                <span className={`font-medium text-xs sm:text-sm ${isCurrentUser ? 'text-primary' : 'text-white'}`}>
                                  {isCurrentUser ? 'You' : bidderName}
                                </span>
                              </div>
                            </td>
                            <td className="px-2 sm:px-4 py-2 sm:py-3">
                              <span className="font-bold text-white text-xs sm:text-sm">{formatSOL(bid.amount)} SOL</span>
                            </td>
                            <td className="px-2 sm:px-4 py-2 sm:py-3 hidden sm:table-cell">
                              <span className="text-xs text-gray">{bidTime}</span>
                            </td>
                            <td className="px-2 sm:px-4 py-2 sm:py-3">
                              {index === 0 && <span className="text-xs text-green-400 font-medium">Highest</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center">
                    <p className="text-gray">No bids yet. Be the first!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Place Bid Modal */}
      <Modal
        isOpen={isBidModalOpen}
        onClose={closeModal}
        title={bidPlaced ? 'Bid Placed!' : 'Place Your Bid'}
        size="md"
      >
        {bidPlaced ? (
          /* Success State */
          <div className="text-center py-6">
            <div className="w-20 h-20 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
              <FiCheckCircle className="text-4xl text-green-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">You&apos;re the highest bidder!</h3>
            <p className="text-gray mb-2">
              Your bid of <span className="text-primary font-bold">{bidAmount} SOL</span> has been placed
            </p>
            {bidTxSignature && (
              <a
                href={getExplorerUrl('tx', bidTxSignature)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-4"
              >
                View transaction <FiExternalLink size={12} />
              </a>
            )}
            <div className="bg-dark rounded-xl p-4 mb-6 text-left">
              <p className="text-sm text-gray mb-2">What happens next?</p>
              <ul className="text-sm text-gray-light space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  We&apos;ll notify you if someone outbids you
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  If you win, NFT transfers automatically
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  If outbid, your SOL is refunded instantly
                </li>
              </ul>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" fullWidth onClick={closeModal}>
                Close
              </Button>
              <Link href="/dashboard/bids" className="flex-1">
                <Button variant="primary" fullWidth>
                  View My Bids
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          /* Bid Form */
          <div>
            {/* NFT Preview */}
            <div className="flex items-center gap-4 p-4 bg-dark rounded-xl mb-6">
              <div className="relative w-16 h-16 rounded-lg overflow-hidden">
                <Image src={getImageUrl(auction.nft?.image)} alt={auction.nft?.title || 'NFT'} fill className="object-cover object-top" />
              </div>
              <div>
                <h4 className="font-semibold text-white">{auction.nft?.title}</h4>
                <p className="text-sm text-gray">by {sellerName}</p>
              </div>
            </div>

            {/* Current Bid Info */}
            <div className="grid grid-cols-2 gap-2 sm:gap-4 mb-6">
              <div className="bg-dark rounded-xl p-3 sm:p-4">
                <p className="text-xs sm:text-sm text-gray mb-1">Current Highest</p>
                <p className="text-base sm:text-xl font-bold text-white">{formatSOL(currentBid > 0 ? currentBid : auction.startingPrice)} SOL</p>
              </div>
              <div className="bg-dark rounded-xl p-3 sm:p-4">
                <p className="text-xs sm:text-sm text-gray mb-1">Minimum Bid</p>
                <p className="text-base sm:text-xl font-bold text-primary">{minBid} SOL</p>
              </div>
            </div>

            {/* Bid Input */}
            <div className="mb-6">
              <label className="block text-sm text-gray mb-2">Your Bid Amount</label>
              <div className="relative">
                <input
                  type="number"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  placeholder={`Min ${minBid}`}
                  step={auction.minBidIncrement || 0.01}
                  min={minBid}
                  className="input-dark pr-16 text-xl font-bold"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-secondary font-semibold">
                  SOL
                </span>
              </div>
              {bidAmount && parseFloat(bidAmount) < minBid && (
                <p className="text-red-500 text-sm mt-2">
                  Bid must be at least {minBid} SOL
                </p>
              )}
            </div>

            {/* Quick Bid Buttons */}
            <div className="flex gap-2 mb-6">
              <button
                onClick={() => setBidAmount(minBid.toString())}
                className="flex-1 py-2 bg-dark-200 hover:bg-dark-300 rounded-lg text-sm text-white transition-colors"
              >
                {minBid} SOL
              </button>
              <button
                onClick={() => setBidAmount(formatSOL(minBid + 0.05, 2).toString())}
                className="flex-1 py-2 bg-dark-200 hover:bg-dark-300 rounded-lg text-sm text-white transition-colors"
              >
                {formatSOL(minBid + 0.05, 2)} SOL
              </button>
              <button
                onClick={() => setBidAmount(formatSOL(minBid + 0.1, 2).toString())}
                className="flex-1 py-2 bg-dark-200 hover:bg-dark-300 rounded-lg text-sm text-white transition-colors"
              >
                {formatSOL(minBid + 0.1, 2)} SOL
              </button>
            </div>

            {/* Reserve Warning */}
            {auction.reservePrice > 0 && bidAmount && parseFloat(bidAmount) < auction.reservePrice && (
              <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 mb-6">
                <p className="text-sm text-orange-400 flex items-start gap-2">
                  <FiAlertCircle className="mt-0.5 flex-shrink-0" />
                  Your bid is below the reserve price ({auction.reservePrice} SOL).
                  If no one meets the reserve, the auction may not result in a sale.
                </p>
              </div>
            )}

            {/* Copyright Info (if applicable) */}
            {auction.nft?.copyrightTransfer && (
              <div className={`rounded-xl p-3 mb-4 border ${
                auction.nft.copyrightTransfer === 'full_copyright'
                  ? 'bg-accent-gold/10 border-accent-gold/30'
                  : 'bg-secondary/10 border-secondary/30'
              }`}>
                <p className={`text-xs font-semibold ${auction.nft.copyrightTransfer === 'full_copyright' ? 'text-accent-gold' : 'text-secondary'}`}>
                  {auction.nft.copyrightTransfer === 'full_copyright' ? 'Full Copyright Transfer' : 'License Only'}
                </p>
                <p className="text-xs text-gray-light mt-1">
                  {auction.nft.copyrightTransfer === 'full_copyright'
                    ? 'The winner will own the copyright to this artwork.'
                    : 'The artist retains copyright. Winner receives a license to display and use the NFT.'
                  }
                </p>
              </div>
            )}

            {/* Bidder Agreement Section */}
            {!bidderAgreementSigned ? (
              <div className="mb-6">
                <div className="bg-dark rounded-xl p-4 mb-3">
                  <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                    <FiFileText className="text-primary" /> Bidder Agreement
                  </h4>
                  <div className="max-h-40 overflow-y-auto text-xs text-gray-light leading-relaxed space-y-2 mb-3">
                    <p className="text-white font-semibold">MAYBEART LLC - NFT Auction Bidder Agreement</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Your bid is legally binding. If you win, you are obligated to complete the purchase.</li>
                      <li>If you are outbid, your funds will be returned automatically.</li>
                      <li>Gas fees are non-refundable.</li>
                      <li>
                        {(auction.nft as any)?.copyrightTransfer === 'full_copyright'
                          ? 'Full copyright ownership transfers to the winning bidder upon auction completion.'
                          : 'The artist retains copyright. The winner receives a license to display and use the NFT.'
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
                        name="bidderSignerName"
                        value={bidderSignerName}
                        onChange={(e) => setBidderSignerName(e.target.value)}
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
                    if (!bidderSignerName.trim()) {
                      toast.error('Please type your name to sign');
                      return;
                    }
                    const token = localStorage.getItem('maybeart_token');
                    if (!token || !wallet.publicKey) {
                      toast.error('Please connect your wallet');
                      return;
                    }
                    setSigningBidderAgreement(true);
                    try {
                      await agreementService.signBidder(token, {
                        nftId: auction.nft?._id || auction.nft?.id,
                        signerName: bidderSignerName,
                        signatureWallet: wallet.publicKey.toBase58(),
                      });
                      setBidderAgreementSigned(true);
                      setAgreedToTerms(true);
                      toast.success('Agreement signed!');
                    } catch (err: any) {
                      toast.error('Failed to sign agreement: ' + (err?.message || 'Unknown error'));
                    } finally {
                      setSigningBidderAgreement(false);
                    }
                  }}
                  loading={signingBidderAgreement}
                  disabled={!bidderSignerName.trim() || signingBidderAgreement}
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
                    Signed by {bidderSignerName} on {new Date().toLocaleDateString()}
                  </p>
                </div>

                {/* Processing Step */}
                {isProcessing && bidStep && (
                  <div className="bg-dark rounded-xl p-3 mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm text-white">{bidStep}</span>
                    </div>
                  </div>
                )}

                {/* Submit */}
                {wallet.connected ? (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={handlePlaceBid}
                    loading={isProcessing}
                    disabled={!bidAmount || parseFloat(bidAmount) < minBid || !agreedToTerms || isProcessing}
                  >
                    {isProcessing ? 'Placing Bid...' : (
                      <>
                        <FiArrowUp />
                        Place Bid {bidAmount && `- ${bidAmount} SOL`}
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() => setWalletModalVisible(true)}
                  >
                    <IoWalletOutline /> Connect Wallet to Bid
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default AuctionDetail;

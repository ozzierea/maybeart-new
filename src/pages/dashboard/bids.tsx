import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import Image from 'next/image';
import Link from 'next/link';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { bidService, auctionService } from '@/services/api';
import { claimAuctionNFT } from '@/lib/marketplace';
import { toast } from '@/components/ui/Toast';
import { FiClock, FiTrendingUp, FiExternalLink, FiAlertCircle, FiRefreshCw, FiCheckCircle, FiGift } from 'react-icons/fi';
import { IoWalletOutline } from 'react-icons/io5';
import { getImageUrl } from '@/lib/utils';
import { formatSOL, getExplorerUrl } from '@/lib/solana';

const Bids: React.FC = () => {
  const wallet = useWallet();
  const { setVisible: setWalletModalVisible } = useWalletModal();

  const [myBids, setMyBids] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Claim state: track per-bid claiming status
  const [claimingBidId, setClaimingBidId] = useState<string | null>(null);
  const [claimStep, setClaimStep] = useState('');
  const [claimedMints, setClaimedMints] = useState<Record<string, string>>({}); // bidId -> mintAddress

  const fetchBids = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const token = localStorage.getItem('maybeart_token') || '';
      if (!token) return;
      const data = await bidService.getMyBids(token);
      setMyBids(Array.isArray(data) ? data : []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to fetch bids:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchBids(true);
  }, [fetchBids]);

  // Real-time polling: refresh bids every 10 seconds (same as auction page)
  useEffect(() => {
    const interval = setInterval(() => fetchBids(false), 10000);
    return () => clearInterval(interval);
  }, [fetchBids]);

  const activeBids = myBids.filter(b => b.status === 'active');
  const outbidBids = myBids.filter(b => b.status === 'outbid');
  const wonBids = myBids.filter(b => b.status === 'won');

  // Won bids where NFT is NOT yet minted on blockchain (need to claim)
  const unclaimedBids = wonBids.filter(b => {
    const nft = b.auction?.nft || b.nft;
    return nft && !nft.isMinted && !nft.mintAddress && !claimedMints[b._id];
  });

  const getTimeLeft = (endTime: string) => {
    if (!endTime) return 'N/A';
    const diff = new Date(endTime).getTime() - Date.now();
    if (diff <= 0) return 'Ended';
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-400';
      case 'outbid': return 'text-red-400';
      case 'won': return 'text-primary';
      default: return 'text-gray';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active': return 'Active';
      case 'outbid': return 'Outbid';
      case 'won': return 'Won';
      case 'refunded': return 'Refunded';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  // Handle Claim NFT inline (no navigation needed)
  const handleClaimNFT = async (bid: any) => {
    const nft = bid.auction?.nft || bid.nft;
    const auctionId = bid.auction?._id || bid.auction;

    if (!wallet.connected || !wallet.publicKey) {
      toast.error('Please connect your Phantom wallet first');
      setWalletModalVisible(true);
      return;
    }

    setClaimingBidId(bid._id);
    setClaimStep('Preparing to mint your NFT...');

    try {
      // Build the full image URL
      const imageUrl = getImageUrl(nft?.image);

      const result = await claimAuctionNFT(
        wallet,
        {
          nftTitle: nft?.title || 'Untitled',
          nftDescription: nft?.description || '',
          nftCategory: nft?.category || 'Digital Art',
          nftType: (nft?.type as 'digital' | 'physical') || 'digital',
          nftImageUrl: imageUrl,
          royaltyPercent: nft?.royaltyPercent || 5,
        },
        (step) => setClaimStep(step)
      );

      // Save mint data to backend
      const token = localStorage.getItem('maybeart_token');
      if (token && auctionId) {
        try {
          await auctionService.claimNFT(auctionId, token, {
            mintAddress: result.mintAddress,
            signature: result.mintAddress,
            metadataUri: result.metadataUri,
            imageUri: result.imageUri,
          });
        } catch (backendErr) {
          console.error('Backend claim update failed:', backendErr);
        }
      }

      // Store the mint address for this bid
      setClaimedMints(prev => ({ ...prev, [bid._id]: result.mintAddress }));
      setClaimingBidId(null);
      setClaimStep('');
      toast.success(`NFT "${nft?.title}" claimed! It is now in your Phantom wallet.`);

      // Refresh bids to update state from backend
      setTimeout(() => fetchBids(false), 2000);
    } catch (err: any) {
      setClaimingBidId(null);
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

  return (
    <DashboardLayout title="My Bids - MaybeArt" showSearch onSearch={(q) => setSearchQuery(q)}>
      {/* Action Bar */}
      <div className="mb-6 flex items-center justify-between">
        <p className="text-xs text-gray">
          {lastUpdated && `Auto-updates every 10s`}
        </p>
        <button
          onClick={() => fetchBids(false)}
          className="p-2 rounded-lg bg-dark-100 border border-dark-200 hover:border-primary transition-colors text-gray hover:text-white"
          title="Refresh bids"
        >
          <FiRefreshCw size={18} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-white">{myBids.length}</p>
          <p className="text-sm text-gray">Total Bids</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-green-500">{activeBids.length}</p>
          <p className="text-sm text-gray">Active</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-red-500">{outbidBids.length}</p>
          <p className="text-sm text-gray">Lost Bids</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-primary">{wonBids.length}</p>
          <p className="text-sm text-gray">Won</p>
        </div>
      </div>

      {/* Unclaimed NFTs Banner */}
      {unclaimedBids.length > 0 && (
        <div className="bg-primary/10 border border-primary/40 rounded-xl p-5 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <FiGift className="text-primary text-2xl" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-white text-lg mb-1">
                You have {unclaimedBids.length} unclaimed NFT{unclaimedBids.length > 1 ? 's' : ''}!
              </p>
              <p className="text-sm text-gray mb-1">
                Click &quot;Claim NFT&quot; below to mint directly to your Phantom wallet (~0.02 SOL gas fee).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Outbid Alert */}
      {outbidBids.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6 flex items-center gap-3">
          <FiAlertCircle className="text-red-500 text-xl flex-shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-red-400">You&apos;ve been outbid on {outbidBids.length} item(s)!</p>
            <p className="text-sm text-gray">Visit the auction to increase your bid</p>
          </div>
        </div>
      )}

      {/* Bids List */}
      {loading ? (
        <div className="text-center py-20 bg-dark-100 rounded-xl border border-dark-200">
          <FiTrendingUp className="text-4xl text-gray mx-auto mb-4 animate-pulse" />
          <h3 className="text-xl font-semibold text-white mb-2">Loading bids...</h3>
        </div>
      ) : myBids.length > 0 ? (
        <div className="space-y-4">
          {myBids.filter(bid => {
            if (!searchQuery) return true;
            const nft = bid.auction?.nft || bid.nft;
            return nft?.title?.toLowerCase().includes(searchQuery.toLowerCase());
          }).map((bid) => {
            const nft = bid.auction?.nft || bid.nft;
            const auctionId = bid.auction?._id || bid.auction;
            const isWon = bid.status === 'won';
            const mintAddress = claimedMints[bid._id] || nft?.mintAddress;
            const isUnclaimed = isWon && nft && !nft.isMinted && !nft.mintAddress && !claimedMints[bid._id];
            const isClaimed = isWon && (claimedMints[bid._id] || (nft && (nft.isMinted || nft.mintAddress)));
            const isThisClaiming = claimingBidId === bid._id;

            return (
            <div
              key={bid._id}
              className={`bg-dark-100 rounded-xl border p-4 md:p-6 ${
                isUnclaimed || isThisClaiming ? 'border-primary ring-1 ring-primary/30' :
                isClaimed ? 'border-green-500/50' :
                bid.status === 'active' ? 'border-green-500/50' :
                bid.status === 'won' ? 'border-primary/50' :
                bid.status === 'outbid' ? 'border-red-500/50' : 'border-dark-200'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                {/* NFT Info */}
                <div className="flex items-center gap-4 flex-1">
                  {(nft?.image) && (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                      <Image
                        src={getImageUrl(nft.image)}
                        alt={nft?.title || 'NFT'}
                        fill
                        className="object-cover object-top"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <Link href={`/auction/${bid.auction?.slug || auctionId}`}>
                      <h3 className="font-semibold text-white hover:text-primary transition-colors truncate">
                        {nft?.title || 'Untitled'}
                      </h3>
                    </Link>
                    <p className="text-xs text-gray mt-1">
                      Bid placed {new Date(bid.createdAt).toLocaleDateString()}
                    </p>
                    {/* Status badges */}
                    {isThisClaiming && (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-primary/20 text-primary rounded-full text-xs font-medium">
                        <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        Minting...
                      </span>
                    )}
                    {isUnclaimed && !isThisClaiming && (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-primary/20 text-primary rounded-full text-xs font-medium">
                        <FiGift size={10} /> Unclaimed - Mint to your wallet
                      </span>
                    )}
                    {isClaimed && (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full text-xs font-medium">
                        <FiCheckCircle size={10} /> Minted on blockchain
                      </span>
                    )}
                  </div>
                </div>

                {/* Bid Info */}
                <div className="grid grid-cols-3 gap-4 md:gap-8">
                  <div>
                    <p className="text-xs text-gray">{isWon ? 'Winning Bid' : 'Your Bid'}</p>
                    <p className="font-bold text-white">{formatSOL(bid.amount)} SOL</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray">{isWon ? 'Final Price' : 'Current Highest'}</p>
                    <p className="font-bold text-secondary">{formatSOL(bid.auction?.currentBid || bid.auction?.winningBid || bid.amount)} SOL</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray">Status</p>
                    <span className={`inline-flex items-center gap-1 text-sm font-medium ${isClaimed ? 'text-green-400' : getStatusColor(bid.status)}`}>
                      {isClaimed ? 'Claimed' : getStatusLabel(bid.status)}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {isUnclaimed && !isThisClaiming ? (
                    wallet.connected ? (
                      <Button variant="primary" size="sm" onClick={() => handleClaimNFT(bid)}>
                        <FiGift /> Claim NFT
                      </Button>
                    ) : (
                      <Button variant="primary" size="sm" onClick={() => setWalletModalVisible(true)}>
                        <IoWalletOutline /> Connect Wallet
                      </Button>
                    )
                  ) : isThisClaiming ? (
                    <Button variant="primary" size="sm" disabled>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Minting...
                    </Button>
                  ) : isClaimed ? (
                    <div className="flex items-center gap-2">
                      {mintAddress && (
                        <a
                          href={getExplorerUrl('address', mintAddress)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="primary" size="sm">
                            <FiExternalLink /> Solana Explorer
                          </Button>
                        </a>
                      )}
                      <Link href="/dashboard/my-nfts">
                        <Button variant="outline" size="sm">
                          My Collection
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <Link href={`/auction/${bid.auction?.slug || auctionId}`}>
                      <Button variant="outline" size="sm">
                        <FiExternalLink /> View Auction
                      </Button>
                    </Link>
                  )}
                </div>
              </div>

              {/* Bottom section: Claim progress / Time left / Mint info */}
              {isThisClaiming ? (
                <div className="mt-4 pt-4 border-t border-dark-200">
                  <div className="bg-dark rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm text-white font-medium">{claimStep}</p>
                        <p className="text-xs text-gray mt-1">Please approve the transaction in your Phantom wallet</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : isClaimed && mintAddress ? (
                <div className="mt-4 pt-4 border-t border-dark-200">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <FiCheckCircle className="text-green-400 flex-shrink-0" />
                      <span className="text-sm text-green-400 font-medium">Minted successfully</span>
                      <span className="text-xs text-gray font-mono truncate hidden sm:inline">
                        {mintAddress}
                      </span>
                    </div>
                    <a
                      href={getExplorerUrl('address', mintAddress)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline flex-shrink-0"
                    >
                      View on Solana Explorer <FiExternalLink size={10} />
                    </a>
                  </div>
                </div>
              ) : isUnclaimed ? (
                <div className="mt-4 pt-4 border-t border-dark-200 flex items-center gap-2 text-sm">
                  <FiGift className="text-primary" />
                  <span className="text-primary font-medium">
                    Click &quot;Claim NFT&quot; to mint this NFT to your Phantom wallet (~0.02 SOL gas fee)
                  </span>
                </div>
              ) : bid.auction?.endTime && (
                <div className="mt-4 pt-4 border-t border-dark-200 flex items-center gap-2 text-sm">
                  <FiClock className="text-gray" />
                  <span className="text-gray">
                    {new Date(bid.auction.endTime) > new Date() ? 'Ends in ' : 'Ended '}
                  </span>
                  <span className="text-white font-medium">
                    {getTimeLeft(bid.auction.endTime)}
                  </span>
                </div>
              )}
            </div>
            );
          })}
        </div>
      ) : (
        <div className="py-20 bg-dark-100 rounded-xl border border-dark-200 flex flex-col items-center justify-center">
          <FiTrendingUp className="text-4xl text-gray mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No bids yet</h3>
          <p className="text-gray mb-6">Explore auctions and start bidding!</p>
          <Link href="/auctions">
            <Button variant="primary">
              Browse Auctions
            </Button>
          </Link>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Bids;

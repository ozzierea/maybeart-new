import React, { useState, useEffect } from 'react';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import Image from 'next/image';
import Link from 'next/link';
import type { Auction } from '@/data/dummyData';
import { auctionService } from '@/services/api';
import { FiClock, FiUsers, FiTrendingUp, FiFilter, FiChevronDown, FiCheckCircle } from 'react-icons/fi';
import { MdVerified, MdGavel } from 'react-icons/md';
import { getImageUrl } from '@/lib/utils';
import { formatSOL } from '@/lib/solana';

// Countdown Timer Component
const CountdownTimer: React.FC<{ endTime: string; size?: 'sm' | 'md' | 'lg' }> = ({ 
  endTime, 
  size = 'md' 
}) => {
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
    return <span className="text-gray">Loading...</span>;
  }

  if (timeLeft.ended) {
    return <span className="text-red-500 font-semibold">Auction Ended</span>;
  }

  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  const boxSizes = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-16 h-16'
  };

  return (
    <div className={`flex items-center gap-2 ${sizeClasses[size]}`}>
      <div className={`${boxSizes[size]} bg-dark-100 rounded-lg flex flex-col items-center justify-center border border-dark-200`}>
        <span className="font-bold text-white">{timeLeft.days.toString().padStart(2, '0')}</span>
        <span className="text-[10px] text-gray">Days</span>
      </div>
      <span className="text-gray">:</span>
      <div className={`${boxSizes[size]} bg-dark-100 rounded-lg flex flex-col items-center justify-center border border-dark-200`}>
        <span className="font-bold text-white">{timeLeft.hours.toString().padStart(2, '0')}</span>
        <span className="text-[10px] text-gray">Hrs</span>
      </div>
      <span className="text-gray">:</span>
      <div className={`${boxSizes[size]} bg-dark-100 rounded-lg flex flex-col items-center justify-center border border-dark-200`}>
        <span className="font-bold text-white">{timeLeft.minutes.toString().padStart(2, '0')}</span>
        <span className="text-[10px] text-gray">Min</span>
      </div>
      <span className="text-gray">:</span>
      <div className={`${boxSizes[size]} bg-dark-100 rounded-lg flex flex-col items-center justify-center border border-dark-200 border-primary`}>
        <span className="font-bold text-primary">{timeLeft.seconds.toString().padStart(2, '0')}</span>
        <span className="text-[10px] text-gray">Sec</span>
      </div>
    </div>
  );
};

const Auctions: React.FC = () => {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'ending-soon' | 'completed'>('all');
  const [sortBy, setSortBy] = useState<'ending' | 'price-high' | 'price-low' | 'bids'>('ending');

  // Fetch all auctions (active + completed + ended)
  const fetchAllAuctions = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const [active, completed, ended] = await Promise.all([
        auctionService.getAll(),
        auctionService.getAll({ status: 'completed' }),
        auctionService.getAll({ status: 'ended' }),
      ]);
      // Merge and deduplicate by ID
      const all = [...active, ...completed, ...ended];
      const unique = all.filter((a, i) => all.findIndex(b => (b._id || b.id) === (a._id || a.id)) === i);
      setAuctions(unique);
    } catch {
      // Silently fail on poll errors
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchAllAuctions(true);
  }, []);

  // Poll every 15 seconds for real-time status updates (ended, completed, new bids)
  useEffect(() => {
    const interval = setInterval(() => fetchAllAuctions(false), 15000);
    return () => clearInterval(interval);
  }, []);

  // Helper: check if auction is still live
  const isAuctionLive = (auction: Auction) => {
    const timeLeft = new Date(auction.endTime).getTime() - Date.now();
    return timeLeft > 0 && (!auction.status || auction.status === 'active');
  };

  // Filter and sort auctions
  const filteredAuctions = [...auctions]
    .filter((auction) => {
      if (filter === 'all') return true;
      if (filter === 'ending-soon') {
        const timeLeft = new Date(auction.endTime).getTime() - Date.now();
        return timeLeft > 0 && timeLeft < 24 * 60 * 60 * 1000;
      }
      if (filter === 'completed') {
        return auction.status === 'completed' || auction.status === 'ended';
      }
      return true;
    })
    .sort((a, b) => {
      // Live auctions always come first
      const aLive = isAuctionLive(a) ? 0 : 1;
      const bLive = isAuctionLive(b) ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;

      switch (sortBy) {
        case 'ending':
          return new Date(a.endTime).getTime() - new Date(b.endTime).getTime();
        case 'price-high':
          return b.currentBid - a.currentBid;
        case 'price-low':
          return a.currentBid - b.currentBid;
        case 'bids':
          return b.totalBids - a.totalBids;
        default:
          return 0;
      }
    });

  // Stats (only count active auctions)
  const liveAuctions = auctions.filter(isAuctionLive);
  const totalAuctions = liveAuctions.length;
  const totalBids = auctions.reduce((sum, a) => sum + a.totalBids, 0);
  const totalVolume = auctions.reduce((sum, a) => sum + a.currentBid, 0);

  return (
    <Layout
      title="Live NFT Auctions - Bid on Exclusive Art"
      description="Participate in live auctions for exclusive NFTs and physical artwork on Solana. Real-time bidding, transparent pricing, instant settlement."
      keywords={['NFT auction', 'live auction', 'bid on NFT', 'crypto art auction', 'Solana auction', 'art bidding']}
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-500/20 rounded-full mb-4">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-red-400 font-semibold text-sm">LIVE AUCTIONS</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Bid on <span className="text-primary">Exclusive</span> Art
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              Discover rare NFTs and physical artwork available through live auctions. 
              Place your bid and own something truly unique.
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
            <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 text-center border border-dark-200">
              <MdGavel className="text-2xl text-primary mx-auto mb-2" />
              <p className="text-2xl font-bold text-white">{totalAuctions}</p>
              <p className="text-xs text-gray">Active Auctions</p>
            </div>
            <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 text-center border border-dark-200">
              <FiUsers className="text-2xl text-secondary mx-auto mb-2" />
              <p className="text-2xl font-bold text-white">{totalBids}</p>
              <p className="text-xs text-gray">Total Bids</p>
            </div>
            <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 text-center border border-dark-200">
              <FiTrendingUp className="text-2xl text-accent-gold mx-auto mb-2" />
              <p className="text-2xl font-bold text-white">{formatSOL(totalVolume)} SOL</p>
              <p className="text-xs text-gray">Total Volume</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Auctions */}
      <section className="py-8 bg-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            {/* Filter Tabs */}
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  filter === 'all'
                    ? 'bg-primary text-white'
                    : 'bg-dark-100 text-gray hover:text-white'
                }`}
              >
                All Auctions
              </button>
              <button
                onClick={() => setFilter('ending-soon')}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${
                  filter === 'ending-soon'
                    ? 'bg-red-500 text-white'
                    : 'bg-dark-100 text-gray hover:text-white'
                }`}
              >
                <FiClock /> Ending Soon
              </button>
              <button
                onClick={() => setFilter('completed')}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${
                  filter === 'completed'
                    ? 'bg-green-600 text-white'
                    : 'bg-dark-100 text-gray hover:text-white'
                }`}
              >
                <FiCheckCircle /> Completed
              </button>
            </div>

            {/* Sort */}
            <div className="relative">
              <select
                name="sortBy"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="appearance-none bg-dark-100 border border-dark-200 rounded-lg px-4 py-2 pr-10 text-white text-sm focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="ending">Ending Soonest</option>
                <option value="price-high">Highest Bid</option>
                <option value="price-low">Lowest Bid</option>
                <option value="bids">Most Bids</option>
              </select>
              <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray pointer-events-none" />
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-20">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray">Loading auctions...</p>
            </div>
          )}

          {/* Auctions Grid */}
          {!loading && <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredAuctions.map((auction) => {
              const live = isAuctionLive(auction);
              const isSold = auction.status === 'completed';
              const isEnded = auction.status === 'ended' || (!live && !isSold);

              return (
              <Link key={auction.id || auction._id} href={`/auction/${auction.slug || auction.id || auction._id}`}>
                <div className={`card-dark overflow-hidden group cursor-pointer transition-all hover:border-primary/30 ${!live ? 'opacity-80' : ''}`}>
                  <div className="flex flex-col md:flex-row">
                    {/* Image */}
                    <div className="relative w-full md:w-64 h-36 sm:h-48 md:h-auto flex-shrink-0">
                      <Image
                        src={getImageUrl(auction.nft.image)}
                        alt={auction.nft.title}
                        fill
                        className={`object-cover object-top transition-transform duration-500 group-hover:scale-110 ${isSold ? 'grayscale-[30%]' : ''}`}
                      />
                      {/* Sold Overlay */}
                      {isSold && (
                        <div className="absolute inset-0 bg-dark/40 flex items-center justify-center">
                          <span className="px-4 py-2 bg-green-600 text-white rounded-lg font-bold text-lg">SOLD</span>
                        </div>
                      )}
                      {/* Type Badge */}
                      <div className="absolute top-3 left-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          auction.nft.type === 'physical'
                            ? 'bg-accent-gold/90 text-dark'
                            : 'bg-primary/90 text-white'
                        }`}>
                          {auction.nft.type === 'physical' ? 'Physical' : 'Digital'}
                        </span>
                      </div>
                      {/* Status Badge */}
                      <div className="absolute top-3 right-3">
                        {isSold ? (
                          <span className="flex items-center gap-1 px-2 py-1 bg-green-600/90 rounded-full text-xs text-white">
                            <FiCheckCircle size={10} />
                            SOLD
                          </span>
                        ) : isEnded ? (
                          <span className="flex items-center gap-1 px-2 py-1 bg-gray-600/90 rounded-full text-xs text-white">
                            ENDED
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 px-2 py-1 bg-red-500/90 rounded-full text-xs text-white">
                            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                            LIVE
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 p-3 sm:p-5">
                      {/* Title & Artist */}
                      <h3 className="text-xl font-bold text-white mb-2 group-hover:text-primary transition-colors">
                        {auction.nft.title}
                      </h3>
                      <div className="flex items-center gap-2 mb-4">
                        {auction.seller?.avatar && (
                          <div className="relative w-6 h-6 rounded-full overflow-hidden">
                            <Image
                              src={getImageUrl(auction.seller.avatar)}
                              alt={auction.seller?.displayName || 'Artist'}
                              fill
                              className="object-cover"
                            />
                          </div>
                        )}
                        <span className="text-sm text-gray">{auction.seller?.displayName || 'Unknown'}</span>
                        {auction.seller?.isVerified && (
                          <MdVerified className="text-secondary" />
                        )}
                      </div>

                      {/* Bids Info */}
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                          <p className="text-xs text-gray mb-1">{isSold ? 'Winning Bid' : 'Current Bid'}</p>
                          <p className="text-xl font-bold text-white">
                            {formatSOL(auction.winningBid || auction.currentBid || 0)} <span className="text-secondary text-sm">SOL</span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray mb-1">Reserve Price</p>
                          <p className="text-lg font-semibold text-gray-light">
                            {formatSOL(auction.reservePrice)} SOL
                          </p>
                        </div>
                      </div>

                      {/* Reserve / Winner Status */}
                      <div className="mb-4">
                        {isSold ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs">
                            <FiCheckCircle size={10} /> Won by {auction.winner?.displayName || auction.highestBidder?.displayName || 'Unknown'}
                          </span>
                        ) : auction.currentBid >= auction.reservePrice ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs">
                            ✓ Reserve Met
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-orange-500/20 text-orange-400 rounded-full text-xs">
                            Reserve Not Met
                          </span>
                        )}
                        <span className="ml-2 text-xs text-gray">
                          {auction.totalBids} bids
                        </span>
                      </div>

                      {/* Countdown / Result */}
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        {live ? (
                          <>
                            <div>
                              <p className="text-xs text-gray mb-2">Ends in</p>
                              <CountdownTimer endTime={auction.endTime} size="sm" />
                            </div>
                            <Button variant="primary" size="sm" className="whitespace-nowrap">
                              Place Bid
                            </Button>
                          </>
                        ) : isSold ? (
                          <div className="flex items-center gap-2 text-green-400 text-sm font-semibold">
                            <FiCheckCircle /> Auction Completed
                          </div>
                        ) : (
                          <>
                            <span className="text-red-500 font-semibold text-sm">Auction Ended</span>
                            <span className="text-xs text-gray">No sale</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
              );
            })}
          </div>}

          {/* No Results */}
          {!loading && filteredAuctions.length === 0 && (
            <div className="text-center py-20">
              <MdGavel className="text-6xl text-gray mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No auctions found</h3>
              <p className="text-gray">Check back later for new auctions!</p>
            </div>
          )}
        </div>
      </section>

      {/* How Auctions Work */}
      <section className="py-16 bg-dark-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-white text-center mb-12">
            How <span className="text-secondary">Auctions</span> Work
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-4 bg-primary/20 rounded-xl flex items-center justify-center">
                <span className="text-primary font-bold">1</span>
              </div>
              <h3 className="font-semibold text-white mb-2">Find Auction</h3>
              <p className="text-sm text-gray">Browse active auctions and find art you love</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-4 bg-secondary/20 rounded-xl flex items-center justify-center">
                <span className="text-secondary font-bold">2</span>
              </div>
              <h3 className="font-semibold text-white mb-2">Place Bid</h3>
              <p className="text-sm text-gray">Enter your bid amount and confirm with wallet</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-4 bg-accent-purple/20 rounded-xl flex items-center justify-center">
                <span className="text-accent-purple font-bold">3</span>
              </div>
              <h3 className="font-semibold text-white mb-2">Watch & Wait</h3>
              <p className="text-sm text-gray">Monitor the auction and increase bid if outbid</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-4 bg-accent-gold/20 rounded-xl flex items-center justify-center">
                <span className="text-accent-gold font-bold">4</span>
              </div>
              <h3 className="font-semibold text-white mb-2">Win & Receive</h3>
              <p className="text-sm text-gray">If you win, NFT transfers to your wallet</p>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Auctions;

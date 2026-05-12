import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { FiHeart, FiClock, FiCheck, FiEye, FiAlertTriangle, FiMusic, FiImage } from 'react-icons/fi';
import { MdVerified, MdMusicNote } from 'react-icons/md';
import type { NFT } from '@/data/dummyData';
import { getImageUrl } from '@/lib/utils';
import { formatSOL } from '@/lib/solana';

interface NFTCardProps {
  nft: NFT;
  showTimer?: boolean;
  endTime?: string;
}

const NFTCard: React.FC<NFTCardProps> = ({ nft, showTimer = false, endTime }) => {
  const isSold = (nft as any).isSold || false;
  const [mounted, setMounted] = React.useState(false);
  const [timeLeft, setTimeLeft] = React.useState('--:--');

  React.useEffect(() => {
    setMounted(true);
    
    if (!showTimer || !endTime) return;

    const calculateTimeLeft = () => {
      const end = new Date(endTime).getTime();
      const now = new Date().getTime();
      const diff = end - now;

      if (diff <= 0) {
        setTimeLeft('Ended');
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        setTimeLeft(`${days}d ${hours}h`);
      } else {
        setTimeLeft(`${hours}h ${minutes}m`);
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 60000);
    return () => clearInterval(timer);
  }, [showTimer, endTime]);

  return (
    <Link href={`/nft/${nft.slug || nft.id}`}>
      <div className={`card-dark overflow-hidden group cursor-pointer transition-all ${
        isSold ? 'opacity-80' : ''
      }`}>
        {/* Image Container - supports non-square artwork */}
        <div className="relative aspect-[4/3] overflow-hidden">
          <Image
            src={getImageUrl(nft.image)}
            alt={nft.title}
            fill
            className={`object-cover object-top transition-transform duration-500 group-hover:scale-110 ${
              isSold ? 'grayscale-[20%]' : ''
            }`}
          />

          {/* Multi-image indicator */}
          {(nft as any).images && (nft as any).images.length > 1 && (
            <div className="absolute bottom-3 left-3 bg-dark/80 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1 z-10">
              <FiImage className="text-white text-xs" />
              <span className="text-xs font-semibold text-white">{(nft as any).images.length}</span>
            </div>
          )}

          {/* Sold Overlay */}
          {isSold && (
            <div className="absolute inset-0 bg-dark/20 flex items-center justify-center">
              <span className="px-4 py-2 bg-blue-500/90 text-white rounded-lg text-sm font-bold tracking-wide shadow-lg">
                SOLD
              </span>
            </div>
          )}

          {/* Admin Warning Overlay - shown when NFT has an admin note (hidden from gallery) */}
          {(nft as any).adminNote && !isSold && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-amber-900/95 via-amber-900/80 to-transparent pt-8 pb-3 px-3">
              <div className="flex items-start gap-2">
                <FiAlertTriangle className="text-amber-400 text-sm flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-200 leading-tight line-clamp-2">
                  {(nft as any).adminNote}
                </p>
              </div>
            </div>
          )}

          {/* Type Badge */}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
              nft.type === 'physical'
                ? 'bg-accent-gold/90 text-dark'
                : 'bg-primary/90 text-white'
            }`}>
              {nft.type === 'physical' ? 'Physical' : 'Digital'}
            </span>
            {(nft as any).isMusic && (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary/90 text-white flex items-center gap-1">
                <MdMusicNote size={12} /> Music
              </span>
            )}
          </div>

          {/* Timer Badge (for auctions) */}
          {showTimer && timeLeft && !isSold && (
            <div className="absolute top-3 right-3 bg-dark/80 backdrop-blur-sm px-3 py-1 rounded-full flex items-center gap-1">
              <FiClock className="text-secondary text-sm" />
              <span className="text-xs font-semibold text-white">{timeLeft}</span>
            </div>
          )}

          {/* Stats overlay */}
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            <div className="bg-dark/80 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1">
              <FiEye className="text-gray-light text-xs" />
              <span className="text-xs font-semibold text-white">{(nft as any).stats?.views || (nft as any).views || 0}</span>
            </div>
            <div className="bg-dark/80 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1">
              <FiHeart className="text-primary text-xs" />
              <span className="text-xs font-semibold text-white">{nft.likes || 0}</span>
            </div>
          </div>
        </div>

        {/* J45: Content - compact padding */}
        <div className="p-3 min-[400px]:p-2 sm:p-3">
          {/* Title */}
          <h3 className="font-semibold text-white text-sm sm:text-base truncate mb-1 sm:mb-1.5 group-hover:text-primary transition-colors">
            {nft.title}
          </h3>

          {/* Artist */}
          <div className="flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3">
            {nft.artist?.avatar && (
              <div className="relative w-6 h-6 rounded-full overflow-hidden">
                <Image
                  src={getImageUrl(nft.artist.avatar)}
                  alt={nft.artist?.name || 'Artist'}
                  fill
                  className="object-cover"
                />
              </div>
            )}
            <span className="text-xs sm:text-sm text-gray-light truncate">{nft.artist?.name || 'Unknown'}</span>
            {nft.artist?.verified && (
              <MdVerified className="text-secondary text-sm flex-shrink-0" />
            )}
          </div>

          {/* Royalty Shares Info */}
          {(nft as any).hasRoyaltyShares && (nft as any).royaltyShareConfig && (
            <div className="flex items-center gap-2 mb-2 px-2 py-1.5 bg-primary/10 border border-primary/20 rounded-lg">
              <FiMusic className="text-primary text-xs flex-shrink-0" />
              <span className="text-xs text-primary">
                {(nft as any).royaltyShareConfig.sharesAvailable} shares available @ {(nft as any).royaltyShareConfig.pricePerShare} SOL
              </span>
            </div>
          )}

          {/* Price + Action */}
          <div className="flex items-center justify-between pt-2 sm:pt-3 border-t border-dark-200">
            <div>
              <p className="text-xs text-gray">
                {isSold ? 'Sold for' : (nft.isAuction ? 'Current Bid' : 'Price')}
              </p>
              <p className="font-bold text-white">
                {formatSOL(nft.price)} <span className="text-secondary">{nft.currency}</span>
              </p>
            </div>
            {isSold ? (
              <span className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg text-sm font-semibold flex items-center gap-1">
                <FiCheck size={14} /> Sold
              </span>
            ) : (
              <button
                className="px-3 py-1.5 sm:px-4 sm:py-2 bg-primary text-white rounded-lg text-xs sm:text-sm font-semibold hover:bg-primary/80 transition-all"
                aria-label={nft.isAuction ? `Place bid on ${nft.title}` : `Buy ${nft.title}`}
              >
                {nft.isAuction ? 'Bid' : 'Buy'}
              </button>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default NFTCard;

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import NFTCard from '@/components/ui/NFTCard';
import Link from 'next/link';
import Image from 'next/image';
import type { NFT, Artist, Auction } from '@/data/dummyData';
import { nftService, artistService, auctionService, tokenService } from '@/services/api';
import { FiUpload, FiDollarSign, FiUsers, FiTrendingUp, FiArrowRight, FiClock, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { IoWalletOutline } from 'react-icons/io5';
import { MdVerified, MdHowToVote } from 'react-icons/md';
import { BsLightningCharge } from 'react-icons/bs';
import { getImageUrl } from '@/lib/utils';
import { formatSOL } from '@/lib/solana';

// Artists Carousel with next/prev buttons and auto-scroll
const ArtistsCarousel: React.FC<{ artists: Artist[] }> = ({ artists }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }, []);

  const scroll = useCallback((dir: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = 220; // card width + gap
    el.scrollBy({ left: dir === 'left' ? -amount : amount, behavior: 'smooth' });
  }, []);

  // Auto-scroll every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const el = scrollRef.current;
      if (!el) return;
      if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 10) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: 220, behavior: 'smooth' });
      }
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Check scroll on mount and resize
  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    el?.addEventListener('scroll', checkScroll);
    window.addEventListener('resize', checkScroll);
    return () => {
      el?.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, artists]);

  return (
    <div className="relative group">
      {/* Left Arrow */}
      {canScrollLeft && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-dark-100 border border-dark-200 rounded-full flex items-center justify-center text-white hover:bg-primary hover:border-primary transition-all shadow-lg -ml-3"
        >
          <FiChevronLeft size={20} />
        </button>
      )}

      {/* Right Arrow */}
      {canScrollRight && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-dark-100 border border-dark-200 rounded-full flex items-center justify-center text-white hover:bg-primary hover:border-primary transition-all shadow-lg -mr-3"
        >
          <FiChevronRight size={20} />
        </button>
      )}

      {/* Scrollable Container */}
      <div
        ref={scrollRef}
        className="overflow-x-auto pb-4 scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <div className="flex gap-5" style={{ minWidth: 'max-content' }}>
          {artists.map((artist, index) => (
            <Link key={artist.id} href={`/artist/${artist.walletAddress}`}>
              <div className="card-dark p-6 text-center relative w-48 hover:border-primary transition-all cursor-pointer">
                {/* Rank Badge */}
                <div className="absolute top-3 left-3">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    index === 0 ? 'bg-accent-gold text-dark' :
                    index === 1 ? 'bg-gray-light text-dark' :
                    index === 2 ? 'bg-orange-600 text-white' :
                    'bg-dark-200 text-white'
                  }`}>
                    {index + 1}
                  </span>
                </div>

                {/* Avatar */}
                <div className="relative w-20 h-20 mx-auto mb-3">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary to-secondary p-0.5">
                    <div className="w-full h-full rounded-full overflow-hidden bg-dark relative">
                      <Image
                        src={getImageUrl(artist.avatar)}
                        alt={artist.name}
                        fill
                        className="object-cover rounded-full"
                      />
                    </div>
                  </div>
                </div>

                <h3 className="font-semibold text-white text-sm truncate flex items-center justify-center gap-1">
                  {artist.name}
                  {artist.verified && <MdVerified className="text-secondary text-xs" />}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

// Swipeable Hero Card Stack
const HeroCardStack: React.FC<{
  nfts: NFT[];
  liveAuction: Auction | null;
}> = ({ nfts, liveAuction }) => {
  const [stack, setStack] = useState<number[]>([]);
  const [drag, setDrag] = useState({ active: false, startX: 0, currentX: 0 });
  const [exiting, setExiting] = useState<{ idx: number; dir: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Initialize stack order: [0, 1, 2, ...] where 0 is on top
  useEffect(() => {
    if (nfts.length > 0) setStack(nfts.map((_, i) => i));
  }, [nfts]);

  const SWIPE_THRESHOLD = 80;

  const offsetX = drag.active ? drag.currentX - drag.startX : 0;
  const rotation = offsetX * 0.08; // subtle tilt

  const handleStart = useCallback((clientX: number) => {
    if (exiting) return;
    setDrag({ active: true, startX: clientX, currentX: clientX });
  }, [exiting]);

  const handleMove = useCallback((clientX: number) => {
    if (!drag.active) return;
    setDrag(d => ({ ...d, currentX: clientX }));
  }, [drag.active]);

  const handleEnd = useCallback(() => {
    if (!drag.active) return;
    const dx = drag.currentX - drag.startX;
    if (Math.abs(dx) > SWIPE_THRESHOLD && stack.length > 1) {
      const dir = dx > 0 ? 1 : -1;
      setExiting({ idx: stack[0], dir });
      // After animation, move top card to back
      setTimeout(() => {
        setStack(prev => [...prev.slice(1), prev[0]]);
        setExiting(null);
      }, 300);
    }
    setDrag({ active: false, startX: 0, currentX: 0 });
  }, [drag, stack]);

  // Mouse events
  const onMouseDown = (e: React.MouseEvent) => { e.preventDefault(); handleStart(e.clientX); };
  const onMouseMove = useCallback((e: MouseEvent) => handleMove(e.clientX), [handleMove]);
  const onMouseUp = useCallback(() => handleEnd(), [handleEnd]);

  useEffect(() => {
    if (drag.active) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      return () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
      };
    }
  }, [drag.active, onMouseMove, onMouseUp]);

  // Touch events
  const onTouchStart = (e: React.TouchEvent) => handleStart(e.touches[0].clientX);
  const onTouchMove = (e: React.TouchEvent) => handleMove(e.touches[0].clientX);
  const onTouchEnd = () => handleEnd();

  if (stack.length === 0 || nfts.length === 0) {
    return (
      <div className="w-full h-[480px] flex items-center justify-center">
        <div className="w-[360px] h-[420px] bg-dark-300 animate-pulse rounded-2xl" />
      </div>
    );
  }

  // Show up to 3 cards in the stack
  const visibleCards = stack.slice(0, Math.min(3, stack.length));

  return (
    <div className="relative w-[420px] h-[480px] mx-auto select-none" style={{ touchAction: 'pan-y' }}>
      {/* Hint text */}
      <div className="absolute -bottom-8 left-0 right-0 text-center">
        <span className="text-xs text-gray/60 animate-pulse">Swipe to explore</span>
      </div>

      {visibleCards.map((nftIdx, stackPos) => {
        const nft = nfts[nftIdx];
        if (!nft) return null;
        const isTop = stackPos === 0;
        const isExiting = exiting && exiting.idx === nftIdx;
        const artist = nft.artist;
        const isAuction = isTop && liveAuction && liveAuction.nft?.id === nft.id;

        // Positioning: cards behind are offset and scaled
        let cardStyle: React.CSSProperties = {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '360px',
          zIndex: 10 - stackPos,
          transition: isTop && drag.active ? 'none' : 'all 0.3s ease',
          cursor: isTop ? 'grab' : 'default',
          pointerEvents: isTop ? 'auto' : 'none',
        };

        if (isExiting) {
          cardStyle = {
            ...cardStyle,
            transform: `translateX(${exiting.dir * 600}px) rotate(${exiting.dir * 20}deg)`,
            opacity: 0,
            transition: 'all 0.3s ease',
          };
        } else if (isTop && drag.active) {
          cardStyle = {
            ...cardStyle,
            transform: `translateX(${offsetX}px) rotate(${rotation}deg)`,
            cursor: 'grabbing',
          };
        } else if (stackPos === 1) {
          cardStyle = {
            ...cardStyle,
            transform: 'translateX(20px) rotate(3deg) scale(0.96)',
            opacity: 0.7,
          };
        } else if (stackPos === 2) {
          cardStyle = {
            ...cardStyle,
            transform: 'translateX(35px) rotate(6deg) scale(0.92)',
            opacity: 0.4,
          };
        }

        return (
          <div
            key={nftIdx}
            ref={isTop ? cardRef : undefined}
            style={cardStyle}
            onMouseDown={isTop ? onMouseDown : undefined}
            onTouchStart={isTop ? onTouchStart : undefined}
            onTouchMove={isTop ? onTouchMove : undefined}
            onTouchEnd={isTop ? onTouchEnd : undefined}
            className="bg-dark-100 rounded-2xl border border-primary/50 shadow-2xl overflow-hidden"
          >
            {/* Image */}
            <div className="relative h-[280px]">
              <Image
                src={getImageUrl(nft.image)}
                alt={nft.title}
                fill
                priority={isTop}
                className="object-cover object-top pointer-events-none"
                draggable={false}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-100 via-transparent to-transparent" />
              {/* Badges */}
              <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
                {isTop && (
                  <span className="px-3 py-1.5 bg-primary rounded-lg text-xs font-bold text-white">
                    Featured
                  </span>
                )}
                {isAuction && (
                  <span className="px-3 py-1.5 bg-dark/80 backdrop-blur-sm rounded-lg text-xs font-semibold text-white flex items-center gap-1">
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    Live Auction
                  </span>
                )}
              </div>

              {/* Swipe indicator overlay */}
              {isTop && drag.active && Math.abs(offsetX) > 30 && (
                <div className={`absolute inset-0 flex items-center justify-center ${offsetX > 0 ? 'bg-green-500/10' : 'bg-red-500/10'} transition-colors`}>
                  <span className={`text-4xl font-bold ${offsetX > 0 ? 'text-green-400' : 'text-red-400'} opacity-60`}>
                    {offsetX > 0 ? '>' : '<'}
                  </span>
                </div>
              )}
            </div>

            {/* Card Content */}
            <div className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="min-w-0 flex-1 mr-3">
                  <h2 className="text-xl font-bold text-white mb-1 truncate">{nft.title}</h2>
                  <div className="flex items-center gap-2">
                    {artist ? (
                      <>
                        <div className="w-6 h-6 rounded-full overflow-hidden relative border-2 border-primary flex-shrink-0">
                          <Image
                            src={getImageUrl(artist.avatar)}
                            alt={artist.name}
                            fill
                            className="object-cover pointer-events-none"
                            draggable={false}
                          />
                        </div>
                        <span className="text-sm text-gray truncate">{artist.name}</span>
                        {artist.verified && <MdVerified className="text-secondary text-sm flex-shrink-0" />}
                      </>
                    ) : (
                      <span className="text-sm text-gray">--</span>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-gray">{isAuction ? 'Current Bid' : 'Price'}</p>
                  <p className="text-xl font-bold text-secondary">
                    {isAuction && liveAuction
                      ? `${formatSOL(liveAuction.currentBid)} SOL`
                      : `${formatSOL(nft.price)} SOL`}
                  </p>
                </div>
              </div>

              {isAuction && liveAuction ? (
                <Link href={`/auction/${liveAuction.slug || liveAuction.id}`}>
                  <Button variant="primary" size="sm" fullWidth>
                    Place Bid Now
                  </Button>
                </Link>
              ) : (
                <Link href={`/nft/${nft.slug || nft.id}`}>
                  <Button variant="primary" size="sm" fullWidth>
                    View Artwork
                  </Button>
                </Link>
              )}
            </div>
          </div>
        );
      })}

      {/* Card count indicator */}
      {nfts.length > 1 && (
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
          {nfts.slice(0, Math.min(5, nfts.length)).map((_, i) => (
            <div
              key={i}
              className={`w-1.5 h-1.5 rounded-full transition-all ${stack[0] === i ? 'bg-primary w-4' : 'bg-dark-200'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Mobile swipeable hero cards
const MobileHeroCards: React.FC<{
  nfts: NFT[];
  liveAuction: Auction | null;
}> = ({ nfts, liveAuction }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [drag, setDrag] = useState({ active: false, startX: 0, dx: 0 });
  const SWIPE_THRESHOLD = 50;

  const handleStart = (clientX: number) => setDrag({ active: true, startX: clientX, dx: 0 });
  const handleMove = (clientX: number) => {
    if (!drag.active) return;
    setDrag(d => ({ ...d, dx: clientX - d.startX }));
  };
  const handleEnd = () => {
    if (Math.abs(drag.dx) > SWIPE_THRESHOLD && nfts.length > 1) {
      if (drag.dx < 0) setCurrentIdx(i => (i + 1) % nfts.length);
      else setCurrentIdx(i => (i - 1 + nfts.length) % nfts.length);
    }
    setDrag({ active: false, startX: 0, dx: 0 });
  };

  if (nfts.length === 0) {
    return (
      <div className="w-full aspect-square bg-dark-300 animate-pulse rounded-2xl flex items-center justify-center">
        <span className="text-gray text-sm">Loading artwork...</span>
      </div>
    );
  }

  const nft = nfts[currentIdx];
  const isAuction = liveAuction && liveAuction.nft?.id === nft?.id;

  return (
    <div className="relative select-none" style={{ touchAction: 'pan-y' }}>
      <div
        className="card-dark overflow-hidden"
        onTouchStart={(e) => handleStart(e.touches[0].clientX)}
        onTouchMove={(e) => handleMove(e.touches[0].clientX)}
        onTouchEnd={handleEnd}
        onMouseDown={(e) => { e.preventDefault(); handleStart(e.clientX); }}
        onMouseMove={(e) => drag.active && handleMove(e.clientX)}
        onMouseUp={handleEnd}
        onMouseLeave={() => drag.active && handleEnd()}
        style={{
          transform: drag.active ? `translateX(${drag.dx * 0.4}px)` : 'none',
          transition: drag.active ? 'none' : 'transform 0.3s ease',
          cursor: 'grab',
        }}
      >
        <div className="relative aspect-square">
          {nft ? (
            <>
              <Image
                src={getImageUrl(nft.image)}
                alt={nft.title}
                fill
                priority
                className="object-cover object-top pointer-events-none"
                draggable={false}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-100 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <h2 className="text-lg font-bold text-white">{nft.title}</h2>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-gray text-sm">
                    {isAuction ? 'Current Bid' : 'Price'}
                  </span>
                  <span className="text-secondary font-bold">
                    {isAuction && liveAuction
                      ? `${formatSOL(liveAuction.currentBid)} SOL`
                      : `${formatSOL(nft.price)} SOL`}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full h-full bg-dark-300 animate-pulse" />
          )}
        </div>
      </div>

      {/* Dots indicator */}
      {nfts.length > 1 && (
        <div className="flex justify-center gap-1.5 mt-3">
          {nfts.slice(0, Math.min(5, nfts.length)).map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentIdx(i)}
              className={`h-1.5 rounded-full transition-all ${currentIdx === i ? 'bg-primary w-5' : 'bg-dark-200 w-1.5'}`}
            />
          ))}
        </div>
      )}
      <p className="text-center text-xs text-gray/50 mt-1">Swipe to browse</p>
    </div>
  );
};

const Home: React.FC = () => {
  const [mounted, setMounted] = useState(false);
  const [allNfts, setAllNfts] = useState<NFT[]>([]);
  const [allArtists, setAllArtists] = useState<Artist[]>([]);
  const [allAuctions, setAllAuctions] = useState<Auction[]>([]);

  // Token data from API
  const [tokenData, setTokenData] = useState({ price: 0, totalSupply: '0' });

  // Animated counter - starts at 0
  const [stats, setStats] = useState({
    artworks: 0,
    artists: 0,
    sales: 0,
    volume: 0
  });

  // Animate stats when data is loaded
  const animateStats = useCallback((targets: { artworks: number; artists: number; sales: number; volume: number }) => {
    setStats({ artworks: 0, artists: 0, sales: 0, volume: 0 });

    const duration = 2000;
    const steps = 60;
    const interval = duration / steps;

    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;

      setStats({
        artworks: Math.floor(targets.artworks * progress),
        artists: Math.floor(targets.artists * progress),
        sales: Math.floor(targets.sales * progress),
        volume: Math.floor(targets.volume * progress)
      });

      if (step >= steps) clearInterval(timer);
    }, interval);

    return timer;
  }, []);

  useEffect(() => {
    setMounted(true);
    let statsTimer: ReturnType<typeof setInterval> | undefined;

    // Fetch token data
    tokenService.getPrice().then(data => {
      if (data) setTokenData({ price: data.price || 0, totalSupply: data.totalSupply || '0' });
    });

    // Fetch dynamic data from API
    Promise.all([
      nftService.getAll({ limit: 12 }),
      artistService.getAll(),
      auctionService.getActive(),
    ]).then(([nfts, artists, auctions]) => {
      setAllNfts(nfts);
      setAllArtists(artists);
      setAllAuctions(auctions);

      // Derive stats from fetched data and animate
      const totalSales = artists.reduce((sum: number, a: any) => sum + (a.totalSales || 0), 0);
      const totalVolume = nfts.reduce((sum: number, n: any) => sum + (n.price || 0), 0);
      statsTimer = animateStats({
        artworks: nfts.length,
        artists: artists.length,
        sales: totalSales,
        volume: Math.floor(totalVolume),
      });
    });

    return () => {
      if (statsTimer) clearInterval(statsTimer);
    };
  }, [animateStats]);

  // Featured NFTs (first 4)
  const featuredNFTs = allNfts.slice(0, 4);

  // Hero stack NFTs (first 5 for swipeable stack)
  const heroStackNfts = useMemo(() => allNfts.slice(0, 5), [allNfts]);

  // Top Artists (first 4)
  const topArtists = allArtists.slice(0, 4);

  // Live Auction (first one, or null)
  const liveAuction = allAuctions.length > 0 ? allAuctions[0] : null;

  const topArtist = allArtists[0] || null;

  return (
    <Layout
      title="MaybeArt - NFT & Physical Art Marketplace on Solana"
      description="Discover, collect, and sell extraordinary NFTs and physical artwork on the premier Solana marketplace. Support artists, win auctions, earn through staking. Turn your passion into profits."
      keywords={['Solana NFT marketplace', 'buy NFT', 'sell art online', 'crypto art', 'physical art NFT', 'NFT auction', 'artist grants', 'staking rewards']}
    >
      {/* ==================== HERO SECTION ==================== */}
      <section className="relative min-h-[90vh] flex items-center overflow-hidden">
        {/* Background Gradient */}
        <div className="absolute inset-0 bg-gradient-purple" />

        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-50
           left-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent-purple/10 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-dark-100/50 backdrop-blur-sm rounded-full border border-dark-200 mb-6">
                <BsLightningCharge className="text-accent-gold" />
                <span className="text-sm text-gray-light">Powered by Solana</span>
                               
              </div>

              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
                <span className="text-neon-pink">MAYBE</span>
                <span className="text-secondary">ART</span>
                <br />
                <span className="text-white text-3xl md:text-4xl lg:text-5xl">Where Art Meets Blockchain</span>
              </h1>
              <div>  
                
 
               
 </div>

              <p className="text-lg md:text-xl text-gray-light mb-8 max-w-xl mx-auto lg:mx-0">
                Discover, collect, and sell extraordinary NFTs and physical artwork.
                Turn your passion into profits on the premier Solana marketplace.
              </p>


              {/* JOHN BUTLER STUFF */}
       <div
  style={{
    width: '100%',
    height: '100%',
     display:'flex',
    flexDirection:'row'
  }}
>
                                     <img src ='https://s1.ticketm.net/dam/a/8bc/6b6857d4-c27d-49aa-8b49-5f15d1a648bc_SOURCE'/>
                                           <div style={{
                                            display: 'flex',
                                            width: '75%',
                                            flexDirection:'column',
                                            justifyContent:'center',
                                             alignContent:'center',
                                            
                                            height:'100%'
                                          

                                           }}
                          

                                           > 
                                                <h1></h1>                                      <h1  className='text-3xl ml-20 md:text-4xl lg:text-5xl font-bold mb-6 leading-tight'>John Butlers Previously unreleased Material!!</h1>

                                           <p className='ml-20'> In 1994 in Escondido, California Jon Butler along with the band Vitamin played The Metaphor Cafe. 

                                            a 4 track recording was made which contains 5 never before heard songs by John Butler and Ozzie Rea, and minutes of John's usual dialog in between songs. This cassette tape is available for you to bid on.
                                           </p>

                                            <Link href="/auction/auction-john-butler-first-live-performance-e823e8" 
                                            className='ml-20 mt-5'
                                            
                                            >
                  <Button variant="primary" size="lg">
                   JOHN BUTLER AUCTION 
                    <FiArrowRight />
                  </Button>
                </Link>

                                           </div>

                                              
                                           
                                            
 
  

              </div>. 

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-8">
                <Link href="/gallery">
                  <Button variant="primary" size="lg">
                    Explore Gallery 
                    <FiArrowRight />
                  </Button>
                </Link>
                <Link href="/dashboard/create">
                  <Button variant="secondary" size="lg">
                    <FiUpload />
                    Create NFT
                  </Button>
                </Link>
              </div>

              {/* Quick Stats */}
              <div className="flex flex-wrap justify-center lg:justify-start gap-8 pt-4">
                <div>
                  <p className="text-2xl md:text-3xl font-bold text-white">
                    {stats.artworks > 0 ? `${stats.artworks.toLocaleString()}+` : '--'}
                  </p>
                  <p className="text-sm text-gray">Artworks</p>
                </div>
                <div>
                  <p className="text-2xl md:text-3xl font-bold text-white">
                    {stats.artists > 0 ? `${stats.artists.toLocaleString()}+` : '--'}
                  </p>
                  <p className="text-sm text-gray">Artists</p>
                </div>
                <div>
                  <p className="text-2xl md:text-3xl font-bold text-white">
                    {stats.volume > 0 ? `${stats.volume.toLocaleString()} SOL` : '--'}
                  </p>
                  <p className="text-sm text-gray">Volume</p>
                </div>
              </div>
            </div>

            {/* Right Content - Swipeable Hero Cards (Desktop) */}
            <div className="relative hidden lg:block pt-32">
              {/* Background Glow Effects */}
              <div className="absolute top-1/5 left-1/2 -translate-x-1/2 -translate-y-1/6 w-[500px] h-[500px] bg-primary/30 rounded-full blur-[100px]" />

              <div className="relative z-10">
                {/* <HeroCardStack nfts={heroStackNfts} liveAuction={liveAuction} /> */}

                {/* Floating Elements */}
 
                {/* Top Left - Live Bid Notification
                {liveAuction && liveAuction.bids && liveAuction.bids.length > 0 && (
                  <div className="absolute -left-16 top-8 bg-dark-100 border border-green-500/30 rounded-xl p-4 shadow-lg animate-fadeIn" style={{ animationDelay: '0.3s' }}>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                        <FiTrendingUp className="text-green-500 text-xl" />
                      </div>
                      <div>
                        <p className="text-xs text-green-400">New Bid!</p>
                        <p className="text-lg font-bold text-white">+{liveAuction.minBidIncrement} SOL</p>
                        <p className="text-xs text-gray">Just now</p>
                      </div>
                    </div>
                  </div>
                )} */}

                {/* Top Right - Total Volume */}
                {stats.volume > 0 && (
                  <div className="absolute -right-8 top-4 bg-dark-100 border border-secondary/30 rounded-xl p-3 shadow-lg animate-fadeIn" style={{ animationDelay: '0.5s' }}>
                    <div className="text-center">
                      <p className="text-xs text-gray mb-1">Total Volume</p>
                      <p className="text-xl font-bold text-secondary">{stats.volume.toLocaleString()}</p>
                      <p className="text-xs text-secondary">SOL</p>
                    </div>
                  </div>
                )}

                {/* Bottom Left - Artist Card */}
                {topArtist && (
                  <div className="absolute -left-12 bottom-24 bg-dark-100 border border-dark-200 rounded-xl p-3 shadow-lg animate-fadeIn" style={{ animationDelay: '0.7s' }}>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-accent-purple">
                          <Image
                            src={getImageUrl(topArtist.avatar)}
                            alt={topArtist.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-dark-100" />
                      </div>
                      <div>
                        {/* <p className="text-xs text-gray">Top Artist</p>
                        <p className="text-sm font-semibold text-white">{topArtist.name}</p> */}
                        {/* <div className="flex items-center gap-1">
                          <span className="text-xs text-accent-gold">★</span>
                          <span className="text-xs text-gray">{topArtist.totalSales} Sales</span>
                        </div> */}
                      </div>
                    </div>
                  </div>
                )}

                {/* Bottom Right - NFT Count */}
                {allNfts.length > 0 && (
                  <div className="absolute -right-4 bottom-16 bg-gradient-to-r from-primary to-accent-purple rounded-xl p-4 shadow-lg animate-fadeIn" style={{ animationDelay: '0.9s' }}>
                    <div className="text-center">
                      <p className="text-3xl font-bold text-white">
                        {allNfts.length >= 1000
                          ? `${(allNfts.length / 1000).toFixed(1)}K`
                          : allNfts.length}
                      </p>
                      <p className="text-xs text-white/80">NFTs Listed</p>
                    </div>
                  </div>
                )}

                {/* Floating Dots Decoration */}
                <div className="absolute top-1/2 -left-20 w-2 h-2 bg-primary rounded-full animate-ping" style={{ animationDuration: '2s' }} />
                <div className="absolute bottom-1/3 -right-16 w-3 h-3 bg-secondary rounded-full animate-ping" style={{ animationDuration: '3s' }} />
                <div className="absolute top-1/4 right-0 w-2 h-2 bg-accent-purple rounded-full animate-ping" style={{ animationDuration: '2.5s' }} />
              </div>
            </div>

            {/* Mobile Hero - Swipeable Cards */}
            <div className="lg:hidden relative">
              <div className="max-w-sm mx-auto">
                <MobileHeroCards nfts={heroStackNfts} liveAuction={liveAuction} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== LIVE AUCTION BANNER ==================== */}
      {liveAuction && (
        <section className="bg-gradient-to-r from-primary/20 via-accent-purple/20 to-secondary/20 border-y border-dark-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1 bg-red-500/20 rounded-full">
                  <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span className="text-red-400 font-semibold text-sm">LIVE</span>
                </div>
                <div>
                  <p className="text-white font-semibold">{liveAuction.nft.title}</p>
                  <p className="text-sm text-gray">Current bid: <span className="text-secondary font-bold">{formatSOL(liveAuction.currentBid)} SOL</span></p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-gray">
                  <FiClock />
                  <span>Auction active</span>
                </div>
                <Link href={`/auction/${liveAuction.slug || liveAuction.id}`}>
                  <Button variant="primary" size="sm">
                    View Auction
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==================== FEATURED NFTs ==================== */}
      <section className="py-20 bg-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-2">
                Explore <span className="text-primary">Artworks</span>
              </h2>
              <p className="text-gray">Discover extraordinary NFTs from talented artists worldwide</p>
            </div>
            <Link href="/gallery" className="mt-4 md:mt-0">
              <Button variant="outline" size="sm">
                View All
                <FiArrowRight />
              </Button>
            </Link>
          </div>

          {/* NFT Grid */}
          {featuredNFTs.length > 0 ? (
            <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {featuredNFTs.map((nft) => (
                <NFTCard key={nft.id} nft={nft} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-gray text-lg mb-4">No featured artworks available yet.</p>
              <Link href="/dashboard/create">
                <Button variant="primary" size="sm">
                  Be the First to Create
                  <FiArrowRight />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ==================== HOW IT WORKS ==================== */}
      <section className="py-20 bg-dark-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              How It <span className="text-secondary">Works</span>
            </h2>
            <p className="text-gray max-w-2xl mx-auto">
              Turn your passion into profits in just a few simple steps
            </p>
          </div>

          {/* Steps Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Step 1 */}
            <div className="text-center group">
              <div className="w-20 h-20 mx-auto mb-6 bg-dark-200 rounded-2xl flex items-center justify-center border border-dark-300 group-hover:border-primary group-hover:shadow-neon-pink transition-all">
                <IoWalletOutline className="text-3xl text-primary" />
              </div>
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/20 text-primary font-bold text-sm mb-4">1</div>
              <h3 className="text-xl font-semibold text-white mb-2">Connect Wallet</h3>
              <p className="text-gray text-sm">Connect your Phantom wallet to get started</p>
            </div>

            {/* Step 2 */}
            <div className="text-center group">
              <div className="w-20 h-20 mx-auto mb-6 bg-dark-200 rounded-2xl flex items-center justify-center border border-dark-300 group-hover:border-secondary group-hover:shadow-neon-cyan transition-all">
                <FiUpload className="text-3xl text-secondary" />
              </div>
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-secondary/20 text-secondary font-bold text-sm mb-4">2</div>
              <h3 className="text-xl font-semibold text-white mb-2">Upload Artwork</h3>
              <p className="text-gray text-sm">Upload your digital or physical artwork</p>
            </div>

            {/* Step 3 */}
            <div className="text-center group">
              <div className="w-20 h-20 mx-auto mb-6 bg-dark-200 rounded-2xl flex items-center justify-center border border-dark-300 group-hover:border-accent-purple group-hover:shadow-neon-purple transition-all">
                <BsLightningCharge className="text-3xl text-accent-purple" />
              </div>
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-accent-purple/20 text-accent-purple font-bold text-sm mb-4">3</div>
              <h3 className="text-xl font-semibold text-white mb-2">Mint NFT</h3>
              <p className="text-gray text-sm">We pay the gas fee - it&apos;s free for artists!</p>
            </div>

            {/* Step 4 */}
            <div className="text-center group">
              <div className="w-20 h-20 mx-auto mb-6 bg-dark-200 rounded-2xl flex items-center justify-center border border-dark-300 group-hover:border-accent-gold transition-all">
                <FiDollarSign className="text-3xl text-accent-gold" />
              </div>
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-accent-gold/20 text-accent-gold font-bold text-sm mb-4">4</div>
              <h3 className="text-xl font-semibold text-white mb-2">Get Paid</h3>
              <p className="text-gray text-sm">Earn 75% from every sale instantly</p>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-12">
            <Link href="/dashboard/profile">
              <Button variant="primary" size="lg">
                Create Artist Page
                <FiArrowRight />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== TOP ARTISTS ==================== */}
      <section className="py-20 bg-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-2">
                Top <span className="text-secondary">Artists</span>
              </h2>
              <p className="text-gray">Featured artists and musicians on MaybeArt</p>
            </div>
            <Link href="/gallery" className="mt-4 md:mt-0">
              <Button variant="outline" size="sm">
                View All
                <FiArrowRight />
              </Button>
            </Link>
          </div>

          {/* Artists Carousel with next/prev and auto-scroll */}
          {topArtists.length > 0 ? (
            <ArtistsCarousel artists={allArtists} />
          ) : (
            <div className="text-center py-16">
              <p className="text-gray text-lg mb-4">No artists found yet.</p>
              <Link href="/dashboard/profile">
                <Button variant="primary" size="sm">
                  Become an Artist
                  <FiArrowRight />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ==================== $MAYBEART TOKEN SECTION ==================== */}
      <section className="py-20 bg-gradient-purple relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 rounded-full mb-6">
                <span className="text-primary font-semibold">$MAYBEART</span>
                <span className="text-gray-light">Token</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Empowering <span className="text-primary">Creators</span>
              </h2>
              <p className="text-gray-light mb-8">
                Buy $MAYBEART tokens to participate in governance, vote on artist grants,
                and support the creative community. Stake your tokens to earn voting power.
              </p>

              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 border border-dark-200">
                  <p className="text-sm text-gray mb-1">100 Tokens</p>
                  <p className="text-2xl font-bold text-white">{tokenData.price > 0 ? `${(Math.min(tokenData.price, 0.01) * 100).toFixed(1)} SOL` : '--'}</p>
                </div>
                <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 border border-dark-200">
                  <p className="text-sm text-gray mb-1">Per Token</p>
                  <p className="text-2xl font-bold text-white">{tokenData.price > 0 ? `${Math.min(tokenData.price, 0.01)} SOL` : '--'}</p>
                </div>
                <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 border border-dark-200">
                  <p className="text-sm text-gray mb-1">Total Supply</p>
                  <p className="text-2xl font-bold text-white">{tokenData.totalSupply !== '0' ? `${(parseInt(tokenData.totalSupply.replace(/,/g, '')) / 1000000).toFixed(0)}M` : '--'}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/buy-tokens">
                  <Button variant="primary" size="lg">
                    Buy Tokens
                  </Button>
                </Link>
                <Link href="/staking">
                  <Button variant="secondary" size="lg">
                    Stake & Vote
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Content - Features */}
            <div className="space-y-4">
              <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-6 border border-dark-200 flex items-start gap-4 hover:border-primary transition-colors">
                <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MdHowToVote className="text-2xl text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Governance Voting</h3>
                  <p className="text-sm text-gray">Stake 100+ tokens to get 1 vote on artist grants and platform decisions</p>
                </div>
              </div>

              <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-6 border border-dark-200 flex items-start gap-4 hover:border-secondary transition-colors">
                <div className="w-12 h-12 bg-secondary/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FiUsers className="text-2xl text-secondary" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Artist Grants</h3>
                  <p className="text-sm text-gray">$5,000 grants funded by 10% of every sale, voted by the community</p>
                </div>
              </div>

              <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-6 border border-dark-200 flex items-start gap-4 hover:border-accent-purple transition-colors">
                <div className="w-12 h-12 bg-accent-purple/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <FiTrendingUp className="text-2xl text-accent-purple" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Platform Growth</h3>
                  <p className="text-sm text-gray">Token value grows with platform success and trading volume</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== STATS SECTION ==================== */}
      <section className="py-16 bg-dark border-t border-dark-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <p className="text-4xl md:text-5xl font-bold text-primary mb-2">
                {stats.artworks > 0 ? `${stats.artworks.toLocaleString()}+` : '--'}
              </p>
              <p className="text-gray">Total Artworks</p>
            </div>
            <div className="text-center">
              <p className="text-4xl md:text-5xl font-bold text-secondary mb-2">
                {stats.artists > 0 ? `${stats.artists.toLocaleString()}+` : '--'}
              </p>
              <p className="text-gray">Artists</p>
            </div>
            <div className="text-center">
              <p className="text-4xl md:text-5xl font-bold text-accent-purple mb-2">
                {stats.sales > 0 ? `${stats.sales.toLocaleString()}+` : '--'}
              </p>
              <p className="text-gray">Total Sales</p>
            </div>
            <div className="text-center">
              <p className="text-4xl md:text-5xl font-bold text-accent-gold mb-2">
                {stats.volume > 0 ? `${stats.volume.toLocaleString()} SOL` : '--'}
              </p>
              <p className="text-gray">Volume Traded</p>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== CTA SECTION ==================== */}
      <section className="py-20 bg-dark-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Start Your <span className="text-primary">Journey</span>?
          </h2>
          <p className="text-gray-light mb-8 max-w-2xl mx-auto">
            Join thousands of artists and collectors on MaybeArt.
            Create your artist page today and turn your passion into profits.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/dashboard/profile">
              <Button variant="primary" size="lg">
                Create Artist Page
                <FiArrowRight />
              </Button>
            </Link>
            <Link href="/gallery">
              <Button variant="secondary" size="lg">
                Explore Gallery
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Home;

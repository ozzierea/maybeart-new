import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/layout/Layout';
import NFTCard from '@/components/ui/NFTCard';
import Button from '@/components/ui/Button';
import { nftService } from '@/services/api';
import { getImageUrl } from '@/lib/utils';
import { shortenAddress } from '@/lib/solana';
import type { NFT } from '@/data/dummyData';
import {
  FiUser,
  FiCopy,
  FiExternalLink,
  FiGrid,
  FiImage,
} from 'react-icons/fi';
import { FaTwitter, FaInstagram, FaDiscord } from 'react-icons/fa';
import { toast } from '@/components/ui/Toast';

interface ArtistProfile {
  id: string;
  walletAddress: string;
  displayName: string;
  bio: string;
  avatar: string;
  role: string;
  isVerified: boolean;
  socialLinks: {
    twitter?: string;
    instagram?: string;
    discord?: string;
  };
  stats: {
    nftsCreated: number;
    nftsSold: number;
    totalEarnings: number;
    followers: number;
  };
  createdAt: string;
}

const ArtistProfilePage: React.FC = () => {
  const router = useRouter();
  const { walletAddress } = router.query;

  const [artist, setArtist] = useState<ArtistProfile | null>(null);
  const [createdNfts, setCreatedNfts] = useState<NFT[]>([]);
  const [collectedNfts, setCollectedNfts] = useState<NFT[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'created' | 'collected'>('created');

  const API_BASE = process.env.NEXT_PUBLIC_API_URL!;

  useEffect(() => {
    if (!walletAddress || typeof walletAddress !== 'string') return;

    const fetchArtist = async () => {
      setLoading(true);
      try {
        // Fetch artist profile by wallet address
        const res = await fetch(`${API_BASE}/users/wallet/${walletAddress}`);
        if (res.ok) {
          const json = await res.json();
          setArtist(json.data || null);
          const userId = json.data?._id || json.data?.id;
          if (userId) {
            // C13: Fetch Created NFTs (minted by user) and Collected (purchased by user) separately
            const [created, owned] = await Promise.all([
              nftService.getByCreator(userId).catch(() => []),
              nftService.getByOwner(userId).catch(() => []),
            ]);
            setCreatedNfts(Array.isArray(created) ? created : []);
            setCollectedNfts(Array.isArray(owned) ? owned : []);
          }
        } else {
          setArtist(null);
        }
      } catch (err) {
        console.error('Failed to fetch artist:', err);
        setArtist(null);
      } finally {
        setLoading(false);
      }
    };

    fetchArtist();
  }, [walletAddress, API_BASE]);

  const copyWalletAddress = () => {
    if (walletAddress && typeof walletAddress === 'string') {
      navigator.clipboard.writeText(walletAddress);
      toast.success('Wallet address copied!');
    }
  };

  const getAvatarUrl = (avatar: string | undefined) => {
    if (!avatar) return null;
    return getImageUrl(avatar);
  };

  if (loading) {
    return (
      <Layout title="Loading... - MaybeArt">
        <div className="min-h-screen bg-dark flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray">Loading profile...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!artist) {
    return (
      <Layout title="Artist Not Found - MaybeArt">
        <div className="min-h-screen bg-dark flex items-center justify-center">
          <div className="text-center">
            <div className="w-24 h-24 bg-dark-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FiUser className="text-4xl text-gray" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Artist Not Found</h1>
            <p className="text-gray mb-6">
              The artist profile you&apos;re looking for doesn&apos;t exist or has been removed.
            </p>
            <Button variant="primary" onClick={() => router.push('/gallery')}>
              Browse Gallery
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={`${artist.displayName || 'Artist'} - MaybeArt`}
      description={artist.bio || `View ${artist.displayName}'s NFT collection on MaybeArt`}
    >
      {/* Hero Section */}
      <section className="relative bg-gradient-purple py-12 pt-24">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,0.3),transparent_50%)]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Avatar */}
            <div className="relative">
              <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center overflow-hidden border-4 border-dark-100">
                {artist.avatar ? (
                  <img
                    src={getAvatarUrl(artist.avatar) || ''}
                    alt={artist.displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-5xl font-bold text-white">
                    {artist.displayName ? artist.displayName.charAt(0).toUpperCase() : '?'}
                  </span>
                )}
              </div>
              {artist.isVerified && (
                <div className="absolute bottom-2 right-2 w-8 h-8 bg-primary rounded-full flex items-center justify-center border-2 border-dark-100">
                  <span className="text-white text-sm">✓</span>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                <h1 className="text-3xl md:text-4xl font-bold text-white">
                  {artist.displayName || 'Anonymous Artist'}
                </h1>
                {artist.isVerified && (
                  <span className="px-2 py-1 bg-primary/20 text-primary text-xs font-semibold rounded-full">
                    Verified
                  </span>
                )}
              </div>

              <p className="text-primary capitalize mb-4">{artist.role}</p>

              {/* C12: Wallet Address - removed explorer button */}
              <div className="inline-flex items-center gap-2 bg-dark-100/50 backdrop-blur-sm rounded-lg px-4 py-2 mb-4">
                <span className="font-mono text-xs text-gray break-all">
                  {walletAddress && typeof walletAddress === 'string'
                    ? walletAddress
                    : ''}
                </span>
                <button
                  onClick={copyWalletAddress}
                  className="text-gray hover:text-white transition-colors flex-shrink-0"
                >
                  <FiCopy size={14} />
                </button>
              </div>

              {/* Bio */}
              {artist.bio && (
                <p className="text-gray-light max-w-2xl mb-6">{artist.bio}</p>
              )}

              {/* Social Links */}
              <div className="flex items-center justify-center md:justify-start gap-3">
                {artist.socialLinks?.twitter && (
                  <a
                    href={`https://twitter.com/${artist.socialLinks.twitter.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 bg-[#1DA1F2]/20 hover:bg-[#1DA1F2]/30 rounded-lg flex items-center justify-center transition-colors"
                  >
                    <FaTwitter className="text-[#1DA1F2]" />
                  </a>
                )}
                {artist.socialLinks?.instagram && (
                  <a
                    href={`https://instagram.com/${artist.socialLinks.instagram.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 bg-[#E4405F]/20 hover:bg-[#E4405F]/30 rounded-lg flex items-center justify-center transition-colors"
                  >
                    <FaInstagram className="text-[#E4405F]" />
                  </a>
                )}
                {artist.socialLinks?.discord && (
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      navigator.clipboard.writeText(artist.socialLinks?.discord || '');
                      toast.success('Discord username copied!');
                    }}
                    className="w-10 h-10 bg-[#5865F2]/20 hover:bg-[#5865F2]/30 rounded-lg flex items-center justify-center transition-colors"
                  >
                    <FaDiscord className="text-[#5865F2]" />
                  </a>
                )}
              </div>
            </div>

            {/* C11: Stats - removed followers */}
            <div className="grid grid-cols-3 gap-4 md:gap-6">
              <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-white">{artist.stats?.nftsCreated || 0}</p>
                <p className="text-xs text-gray">Created</p>
              </div>
              <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-white">{artist.stats?.nftsSold || 0}</p>
                <p className="text-xs text-gray">Sold</p>
              </div>
              <div className="bg-dark-100/50 backdrop-blur-sm rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-secondary">{parseFloat((artist.stats?.totalEarnings || 0).toFixed(2))}</p>
                <p className="text-xs text-gray">SOL Earned</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NFTs Section */}
      <section className="py-12 bg-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Tabs */}
          <div className="flex items-center gap-4 mb-8 border-b border-dark-200">
            <button
              onClick={() => setActiveTab('created')}
              className={`flex items-center gap-2 pb-4 px-2 border-b-2 transition-colors ${
                activeTab === 'created'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray hover:text-white'
              }`}
            >
              <FiGrid />
              Created
            </button>
            <button
              onClick={() => setActiveTab('collected')}
              className={`flex items-center gap-2 pb-4 px-2 border-b-2 transition-colors ${
                activeTab === 'collected'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray hover:text-white'
              }`}
            >
              <FiImage />
              Collected
            </button>
          </div>

          {/* C13: NFT Grid - Created vs Collected */}
          {(activeTab === 'created' ? createdNfts : collectedNfts).length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
              {(activeTab === 'created' ? createdNfts : collectedNfts).map((nft) => (
                <NFTCard key={nft.id} nft={nft} />
              ))}
            </div>
          ) : (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="w-24 h-24 mb-6 bg-dark-100 rounded-full flex items-center justify-center">
                <FiImage className="text-4xl text-gray" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">No NFTs yet</h3>
              <p className="text-gray">
                {activeTab === 'created'
                  ? "This artist hasn't created any NFTs yet."
                  : "This artist hasn't collected any NFTs yet."}
              </p>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default ArtistProfilePage;

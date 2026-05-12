import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Image from 'next/image';
import Link from 'next/link';
import { FiMusic, FiDollarSign, FiTrendingUp, FiExternalLink, FiRefreshCw } from 'react-icons/fi';
import { MdMusicNote } from 'react-icons/md';
import { getImageUrl } from '@/lib/utils';
import { formatSOL } from '@/lib/solana';
import { royaltyShareService } from '@/services/api';
import AudioPlayer from '@/components/ui/AudioPlayer';

const RoyaltyShares: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [shares, setShares] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    totalEarnings: 0,
    totalShares: 0,
    totalInvested: 0,
    uniqueNFTs: 0,
  });
  const [earningsHistory, setEarningsHistory] = useState<any[]>([]);

  const fetchEarnings = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const token = localStorage.getItem('maybeart_token');
      if (!token) {
        setLoading(false);
        return;
      }
      const data = await royaltyShareService.getMyEarnings(token);
      setShares(data.shares || []);
      setSummary(data.summary || { totalEarnings: 0, totalShares: 0, totalInvested: 0, uniqueNFTs: 0 });
      setEarningsHistory(data.earningsHistory || []);
    } catch (err) {
      console.error('Failed to fetch royalty earnings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEarnings();
  }, [fetchEarnings]);

  return (
    <DashboardLayout title="My Royalty Shares - MaybeArt">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <MdMusicNote className="text-secondary" /> My Royalty Shares
          </h2>
          <p className="text-sm text-gray mt-1">Track your music NFT royalty shares and earnings</p>
        </div>
        <button
          onClick={() => fetchEarnings(true)}
          className="p-2 text-gray hover:text-white hover:bg-dark-200 rounded-lg transition-colors"
          title="Refresh"
        >
          <FiRefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-dark-100 rounded-xl border border-dark-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
              <FiMusic className="text-primary" />
            </div>
            <div>
              <p className="text-xs text-gray">Total Shares</p>
              <p className="text-xl font-bold text-white">{summary.totalShares}</p>
            </div>
          </div>
          <p className="text-xs text-gray">across {summary.uniqueNFTs} music NFT(s)</p>
        </div>

        <div className="bg-dark-100 rounded-xl border border-dark-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <FiTrendingUp className="text-green-500" />
            </div>
            <div>
              <p className="text-xs text-gray">Total Earnings</p>
              <p className="text-xl font-bold text-green-400">{formatSOL(summary.totalEarnings)} SOL</p>
            </div>
          </div>
          <p className="text-xs text-gray">from royalty distributions</p>
        </div>

        <div className="bg-dark-100 rounded-xl border border-dark-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-secondary/20 rounded-lg flex items-center justify-center">
              <FiDollarSign className="text-secondary" />
            </div>
            <div>
              <p className="text-xs text-gray">Total Invested</p>
              <p className="text-xl font-bold text-white">{formatSOL(summary.totalInvested)} SOL</p>
            </div>
          </div>
          <p className="text-xs text-gray">in royalty share purchases</p>
        </div>

        <div className="bg-dark-100 rounded-xl border border-dark-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-accent-gold/20 rounded-lg flex items-center justify-center">
              <FiTrendingUp className="text-accent-gold" />
            </div>
            <div>
              <p className="text-xs text-gray">ROI</p>
              <p className="text-xl font-bold text-accent-gold">
                {summary.totalInvested > 0
                  ? `${((summary.totalEarnings / summary.totalInvested) * 100).toFixed(1)}%`
                  : '0%'}
              </p>
            </div>
          </div>
          <p className="text-xs text-gray">return on investment</p>
        </div>
      </div>

      {/* My Shares List */}
      {loading ? (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 bg-dark-100 rounded-full flex items-center justify-center animate-pulse">
            <FiMusic className="text-4xl text-gray" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Loading royalty shares...</h3>
        </div>
      ) : shares.length > 0 ? (
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-white">My Shares ({shares.length})</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {shares.map((share: any) => (
              <div
                key={share._id || share.id}
                className="bg-dark-100 rounded-xl border border-dark-200 overflow-hidden hover:border-primary/50 transition-colors"
              >
                {/* NFT Image + Audio */}
                <div className="relative aspect-video">
                  {share.nft?.image && (
                    <Image
                      src={getImageUrl(share.nft.image)}
                      alt={share.nft?.title || 'Music NFT'}
                      fill
                      className="object-cover object-top"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-dark via-transparent to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-secondary/90 text-white flex items-center gap-1">
                      <MdMusicNote size={12} /> {share.shares} Share(s)
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="text-white font-semibold truncate">{share.nft?.title || 'Unknown'}</p>
                    <p className="text-xs text-gray-light">by {share.nft?.creator?.displayName || 'Unknown'}</p>
                  </div>
                </div>

                {/* Audio Player */}
                {share.nft?.audioFile && (
                  <div className="px-3 pt-3">
                    <AudioPlayer
                      src={getImageUrl(share.nft.audioFile)}
                      compact
                    />
                  </div>
                )}

                {/* Share Details */}
                <div className="p-4 space-y-3">
                  {/* Ownership Info */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-dark rounded-lg p-2.5 text-center">
                      <p className="text-xs text-gray">Royalty Rights</p>
                      <p className="text-lg font-bold text-primary">{share.percentOwned}%</p>
                    </div>
                    <div className="bg-dark rounded-lg p-2.5 text-center">
                      <p className="text-xs text-gray">Invested</p>
                      <p className="text-lg font-bold text-white">{formatSOL(share.totalPrice)} SOL</p>
                    </div>
                  </div>

                  {/* Earnings */}
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray">Earnings</span>
                      <span className="text-lg font-bold text-green-400">
                        {formatSOL(share.totalEarnings || 0)} SOL
                      </span>
                    </div>
                    {share.earningsHistory && share.earningsHistory.length > 0 && (
                      <p className="text-xs text-green-400/70 mt-1">
                        {share.earningsHistory.length} distribution(s) received
                      </p>
                    )}
                    {(!share.earningsHistory || share.earningsHistory.length === 0) && (
                      <p className="text-xs text-gray mt-1">
                        Earnings will appear when this NFT generates revenue
                      </p>
                    )}
                  </div>

                  {/* View NFT Link */}
                  <Link href={`/nft/${share.nft?.slug || share.nft?._id || share.nft?.id || ''}`}>
                    <div className="flex items-center justify-center gap-1.5 text-sm text-primary hover:text-primary/80 cursor-pointer mt-2">
                      <FiExternalLink size={14} /> View NFT
                    </div>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Earnings History */}
          {earningsHistory.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-semibold text-white mb-4">Earnings History</h3>
              <div className="bg-dark-100 rounded-xl border border-dark-200 overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-dark-200">
                      <th className="text-left p-4 text-gray font-medium">NFT</th>
                      <th className="text-left p-4 text-gray font-medium hidden sm:table-cell">Sale Price</th>
                      <th className="text-left p-4 text-gray font-medium hidden md:table-cell">Royalty %</th>
                      <th className="text-right p-4 text-gray font-medium">Earned</th>
                      <th className="text-right p-4 text-gray font-medium hidden lg:table-cell">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {earningsHistory.map((eh: any, idx: number) => (
                      <tr key={idx} className="border-b border-dark-200 hover:bg-dark-200/50">
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {eh.nftImage && (
                              <div className="relative w-8 h-8 rounded overflow-hidden flex-shrink-0">
                                <Image src={getImageUrl(eh.nftImage)} alt="" fill className="object-cover object-top" />
                              </div>
                            )}
                            <span className="text-sm text-white truncate max-w-[120px]">{eh.nftTitle}</span>
                          </div>
                        </td>
                        <td className="p-4 hidden sm:table-cell text-sm text-gray">
                          {formatSOL(eh.salePrice)} SOL
                        </td>
                        <td className="p-4 hidden md:table-cell text-sm text-gray">
                          {eh.royaltyPercent}%
                        </td>
                        <td className="p-4 text-right">
                          <span className="text-sm font-semibold text-green-400">
                            +{formatSOL(eh.amount)} SOL
                          </span>
                        </td>
                        <td className="p-4 text-right hidden lg:table-cell text-xs text-gray">
                          {new Date(eh.distributedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Empty State */
        <div className="bg-dark-100 rounded-xl border border-dark-200 py-20 flex flex-col items-center justify-center">
          <div className="w-24 h-24 mb-6 bg-dark rounded-full flex items-center justify-center">
            <MdMusicNote className="text-4xl text-gray" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No Royalty Shares Yet</h3>
          <p className="text-gray mb-6 text-center max-w-md">
            Browse music NFTs and buy royalty shares to earn from future sales. Each share gives you a percentage of royalty income.
          </p>
          <Link href="/gallery">
            <button className="px-6 py-3 bg-primary text-white rounded-lg font-semibold hover:bg-primary/80 transition-colors">
              Browse Music NFTs
            </button>
          </Link>
        </div>
      )}
    </DashboardLayout>
  );
};

export default RoyaltyShares;

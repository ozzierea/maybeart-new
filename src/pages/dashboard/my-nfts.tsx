import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Image from 'next/image';
import Link from 'next/link';
import { toast } from '@/components/ui/Toast';
import { nftService } from '@/services/api';
import { FiGrid, FiList, FiSearch, FiPlus, FiMoreVertical, FiEdit, FiTrash2, FiExternalLink, FiAlertTriangle, FiShoppingBag, FiRefreshCw } from 'react-icons/fi';
import { MdMusicNote } from 'react-icons/md';
import { getImageUrl } from '@/lib/utils';
import { formatSOL } from '@/lib/solana';
import AudioPlayer from '@/components/ui/AudioPlayer';

const MyNFTs: React.FC = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  // F26: Single-level filter: All | Created | For Sale | Sold | Purchased
  const [filter, setFilter] = useState<'all' | 'created' | 'for_sale' | 'sold' | 'purchased'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [userNFTs, setUserNFTs] = useState<any[]>([]);
  const [purchasedNFTs, setPurchasedNFTs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Delete confirmation modal state
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; nftId: string; nftTitle: string }>({
    isOpen: false,
    nftId: '',
    nftTitle: '',
  });
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchNFTs = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const token = localStorage.getItem('maybeart_token');
      if (!token) {
        setLoading(false);
        return;
      }
      const [created, owned] = await Promise.all([
        nftService.getMyCreated(token),
        nftService.getMyOwned(token),
      ]);
      const mapped = created.map((nft: any) => ({
        ...nft,
        status: nft.isSold ? 'sold' : 'for_sale',
        views: nft.views || 0,
        likes: nft.likes || 0,
      }));
      setUserNFTs(mapped);
      setPurchasedNFTs(owned.map((nft: any) => ({
        ...nft,
        views: nft.views || 0,
        likes: nft.likes || 0,
      })));
    } catch (err) {
      console.error('Failed to fetch artworks:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNFTs();
  }, [fetchNFTs]);

  // Open delete confirmation modal
  const openDeleteModal = (id: string, title: string) => {
    setDeleteModal({ isOpen: true, nftId: id, nftTitle: title });
    setOpenMenuId(null);
  };

  // Handle confirmed delete
  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL!;
      const token = localStorage.getItem('maybeart_token');

      const res = await fetch(`${apiUrl}/nfts/${deleteModal.nftId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        setUserNFTs(prev => prev.filter(nft => nft.id !== deleteModal.nftId));
        toast.success(`"${deleteModal.nftTitle}" has been deleted`);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.message || 'Failed to delete artwork');
      }
    } catch (err) {
      toast.error('Failed to delete artwork');
    } finally {
      setIsDeleting(false);
      setDeleteModal({ isOpen: false, nftId: '', nftTitle: '' });
    }
  };

  // Handle edit NFT
  const handleEdit = (id: string) => {
    setOpenMenuId(null);
    window.location.href = `/dashboard/edit-nft/${id}`;
  };

  // F26: Combined filter for all NFTs (created + purchased)
  const allNFTs = [
    ...userNFTs.map(nft => ({ ...nft, _tab: 'created' as const })),
    ...purchasedNFTs.map(nft => ({ ...nft, _tab: 'purchased' as const, status: 'purchased' })),
  ];

  const filteredNFTs = allNFTs
    .filter(nft => {
      if (filter === 'created') return nft._tab === 'created';
      if (filter === 'for_sale') return nft._tab === 'created' && nft.status === 'for_sale';
      if (filter === 'sold') return nft._tab === 'created' && nft.status === 'sold';
      if (filter === 'purchased') return nft._tab === 'purchased';
      return true; // 'all'
    })
    .filter(nft => {
      if (searchQuery && !nft.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.status === 'for_sale' && b.status !== 'for_sale') return -1;
      if (a.status !== 'for_sale' && b.status === 'for_sale') return 1;
      return 0;
    });

  return (
    <DashboardLayout title="My Artworks - MaybeArt" showSearch onSearch={(q) => setSearchQuery(q)}>
      {/* Action Bar */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Link href="/dashboard/create">
            <Button variant="primary" size="sm">
              <FiPlus /> Create NFT
            </Button>
          </Link>
          <button
            onClick={() => fetchNFTs(true)}
            className="p-2 text-gray hover:text-white hover:bg-dark-200 rounded-lg transition-colors"
            title="Refresh"
          >
            <FiRefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* F26: Single-level filter bar */}
      <div className="bg-dark-100 rounded-xl border border-dark-200 p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">

          {/* Filter Tabs: All | Created | For Sale | Sold | Purchased */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'all' ? 'bg-primary text-white' : 'bg-dark-200 text-gray hover:text-white'
              }`}
            >
              All ({allNFTs.length})
            </button>
            <button
              onClick={() => setFilter('created')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'created' ? 'bg-accent-purple text-white' : 'bg-dark-200 text-gray hover:text-white'
              }`}
            >
              Created ({userNFTs.length})
            </button>
            <button
              onClick={() => setFilter('for_sale')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'for_sale' ? 'bg-green-500 text-white' : 'bg-dark-200 text-gray hover:text-white'
              }`}
            >
              For Sale ({userNFTs.filter(n => n.status === 'for_sale').length})
            </button>
            <button
              onClick={() => setFilter('sold')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'sold' ? 'bg-blue-500 text-white' : 'bg-dark-200 text-gray hover:text-white'
              }`}
            >
              Sold ({userNFTs.filter(n => n.status === 'sold').length})
            </button>
            <button
              onClick={() => setFilter('purchased')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === 'purchased' ? 'bg-secondary text-white' : 'bg-dark-200 text-gray hover:text-white'
              }`}
            >
              Purchased ({purchasedNFTs.length})
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-dark-200 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'grid' ? 'bg-dark-300 text-white' : 'text-gray hover:text-white'
              }`}
            >
              <FiGrid />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'list' ? 'bg-dark-300 text-white' : 'text-gray hover:text-white'
              }`}
            >
              <FiList />
            </button>
          </div>
        </div>
      </div>

      {/* ===== NFT Grid/List ===== */}
      {loading ? (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 bg-dark-100 rounded-full flex items-center justify-center animate-pulse">
            <FiSearch className="text-4xl text-gray" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Loading artworks...</h3>
        </div>
      ) : filteredNFTs.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            {filteredNFTs.map((nft) => (
              <div key={nft.id} className={`bg-dark-100 rounded-xl border overflow-hidden group transition-all ${
                nft.status === 'sold'
                  ? 'border-blue-500/30 opacity-75'
                  : 'border-dark-200 hover:border-primary/50'
              }`}>
                {/* Image */}
                <div className="relative aspect-[4/3] min-[400px]:aspect-[3/2] sm:aspect-square">
                  <Image
                    src={getImageUrl(nft.image)}
                    alt={nft.title}
                    fill
                    className={`object-cover object-top ${nft.status === 'sold' ? 'grayscale-[30%]' : ''}`}
                  />

                  {/* Sold Overlay */}
                  {nft.status === 'sold' && (
                    <div className="absolute inset-0 bg-dark/30 flex items-center justify-center">
                      <span className="px-4 py-2 bg-blue-500/90 text-white rounded-lg text-sm font-bold tracking-wide">
                        SOLD
                      </span>
                    </div>
                  )}

                  {/* Admin Warning Overlay */}
                  {nft.adminNote && nft.status !== 'sold' && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-amber-900/95 via-amber-900/80 to-transparent pt-10 pb-3 px-3 z-[1]">
                      <div className="flex items-start gap-2">
                        <FiAlertTriangle className="text-amber-400 text-sm flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-200 leading-tight line-clamp-2">
                          {nft.adminNote}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="absolute top-3 left-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      nft.status === 'sold'
                        ? 'bg-blue-500 text-white'
                        : nft.status === 'purchased'
                          ? 'bg-secondary text-white'
                          : 'bg-green-500 text-white'
                    }`}>
                      {nft.status === 'sold' ? 'Sold' : nft.status === 'purchased' ? 'Purchased' : 'For Sale'}
                    </span>
                  </div>

                  {/* Menu Button */}
                  <div className="absolute top-3 right-3">
                    <button
                      onClick={() => setOpenMenuId(openMenuId === nft.id ? null : nft.id)}
                      className="p-2 bg-dark/80 hover:bg-dark rounded-lg text-white transition-colors"
                    >
                      <FiMoreVertical />
                    </button>

                    {/* Dropdown Menu */}
                    {openMenuId === nft.id && (
                      <div className="absolute right-0 top-full mt-1 w-40 bg-dark-100 border border-dark-200 rounded-lg shadow-xl overflow-hidden z-10">
                        <Link href={`/nft/${nft.slug || nft.id}`}>
                          <div className="flex items-center gap-2 px-4 py-2 hover:bg-dark-200 cursor-pointer text-white">
                            <FiExternalLink size={14} /> View
                          </div>
                        </Link>
                        {nft.status !== 'sold' && nft.status !== 'purchased' && (
                          <>
                            <div
                              onClick={() => handleEdit(nft.id)}
                              className="flex items-center gap-2 px-4 py-2 hover:bg-dark-200 cursor-pointer text-white"
                            >
                              <FiEdit size={14} /> Edit
                            </div>
                            <div
                              onClick={() => openDeleteModal(nft.id, nft.title)}
                              className="flex items-center gap-2 px-4 py-2 hover:bg-dark-200 cursor-pointer text-red-400"
                            >
                              <FiTrash2 size={14} /> Delete
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Admin Warning Banner */}
                {nft.adminNote && (
                  <div className="mx-3 mt-3 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                    <div className="flex items-start gap-2">
                      <FiAlertTriangle className="text-amber-400 flex-shrink-0 mt-0.5" size={14} />
                      <div>
                        <p className="text-xs font-semibold text-amber-400 mb-0.5">Action Required</p>
                        <p className="text-xs text-amber-200/80 leading-relaxed">{nft.adminNote}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Audio Player for Music NFTs */}
                {nft.isMusic && nft.audioFile && (
                  <div className="px-3 pt-3">
                    <AudioPlayer
                      src={getImageUrl(nft.audioFile)}
                      title={nft.title}
                      compact
                    />
                  </div>
                )}

                {/* Content */}
                <div className="p-2.5 sm:p-4">
                  <h3 className="font-semibold text-white truncate mb-1.5 sm:mb-2 text-sm sm:text-base flex items-center gap-1.5">
                    {nft.isMusic && <MdMusicNote className="text-secondary flex-shrink-0" />}
                    {nft.title}
                  </h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray">Price</p>
                      <p className="font-bold text-white">{formatSOL(nft.price)} SOL</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray">{nft.views} views</p>
                      <p className="text-xs text-gray">{nft.likes} likes</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* List View */
          <div className="bg-dark-100 rounded-xl border border-dark-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-200">
                  <th className="text-left p-4 text-gray font-medium">Artwork</th>
                  <th className="text-left p-4 text-gray font-medium hidden md:table-cell">Type</th>
                  <th className="text-left p-4 text-gray font-medium">Price</th>
                  <th className="text-left p-4 text-gray font-medium hidden sm:table-cell">Status</th>
                  <th className="text-left p-4 text-gray font-medium hidden lg:table-cell">Views</th>
                  <th className="text-right p-4 text-gray font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredNFTs.map((nft) => (
                  <tr key={nft.id} className="border-b border-dark-200 hover:bg-dark-200/50">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                          <Image src={getImageUrl(nft.image)} alt={nft.title} fill className="object-cover object-top" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-medium text-white truncate block max-w-[150px] flex items-center gap-1">
                            {nft.isMusic && <MdMusicNote className="text-secondary flex-shrink-0" size={14} />}
                            {nft.title}
                          </span>
                          {nft.isMusic && nft.audioFile && (
                            <div className="mt-1 max-w-[200px]">
                              <AudioPlayer src={getImageUrl(nft.audioFile)} compact />
                            </div>
                          )}
                          {nft.adminNote && (
                            <span className="text-xs text-amber-400 flex items-center gap-1 mt-0.5">
                              <FiAlertTriangle size={10} /> {nft.adminNote}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 hidden md:table-cell">
                      <span className={`px-2 py-1 rounded text-xs ${
                        nft.type === 'digital' ? 'bg-primary/20 text-primary' : 'bg-accent-gold/20 text-accent-gold'
                      }`}>
                        {nft.type}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="font-semibold text-white">{formatSOL(nft.price)} SOL</span>
                    </td>
                    <td className="p-4 hidden sm:table-cell">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        nft.status === 'sold'
                          ? 'bg-blue-500/20 text-blue-400'
                          : nft.status === 'purchased'
                            ? 'bg-secondary/20 text-secondary'
                            : 'bg-green-500/20 text-green-400'
                      }`}>
                        {nft.status === 'sold' ? 'Sold' : nft.status === 'purchased' ? 'Purchased' : 'For Sale'}
                      </span>
                    </td>
                    <td className="p-4 hidden lg:table-cell text-gray">{nft.views}</td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/nft/${nft.slug || nft.id}`}>
                          <button className="p-2 hover:bg-dark-300 rounded-lg text-gray hover:text-white transition-colors">
                            <FiExternalLink size={16} />
                          </button>
                        </Link>
                        {nft.status !== 'sold' && nft.status !== 'purchased' && (
                          <>
                            <button
                              onClick={() => handleEdit(nft.id)}
                              className="p-2 hover:bg-dark-300 rounded-lg text-gray hover:text-white transition-colors"
                            >
                              <FiEdit size={16} />
                            </button>
                            <button
                              onClick={() => openDeleteModal(nft.id, nft.title)}
                              className="p-2 hover:bg-dark-300 rounded-lg text-gray hover:text-red-400 transition-colors"
                            >
                              <FiTrash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* Empty State */
        <div className="bg-dark-100 rounded-xl border border-dark-200 py-20 flex flex-col items-center justify-center">
          <div className="w-24 h-24 mb-6 bg-dark rounded-full flex items-center justify-center">
            <FiSearch className="text-4xl text-gray" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            {searchQuery ? 'No artworks found' : 'No artworks yet'}
          </h3>
          <p className="text-gray mb-6">
            {searchQuery ? 'Try a different search term' : 'Start creating your first artwork!'}
          </p>
          <Link href="/dashboard/create">
            <Button variant="primary">
              <FiPlus /> Create NFT
            </Button>
          </Link>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, nftId: '', nftTitle: '' })}
        title="Delete Artwork"
        size="sm"
      >
        <div className="py-4">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center">
              <FiAlertTriangle className="text-3xl text-red-500" />
            </div>
          </div>
          <p className="text-center text-white mb-2">
            Are you sure you want to delete
          </p>
          <p className="text-center text-primary font-semibold mb-4">
            &quot;{deleteModal.nftTitle}&quot;?
          </p>
          <p className="text-center text-sm text-gray mb-6">
            This action cannot be undone. The artwork will be permanently removed.
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              fullWidth
              onClick={() => setDeleteModal({ isOpen: false, nftId: '', nftTitle: '' })}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <button
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default MyNFTs;

import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Image from 'next/image';
import Link from 'next/link';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { orderService } from '@/services/api';
import { claimAuctionNFT } from '@/lib/marketplace';
import { toast } from '@/components/ui/Toast';
import { getImageUrl } from '@/lib/utils';
import { formatSOL, getExplorerUrl } from '@/lib/solana';
import {
  FiPackage, FiTruck, FiCheckCircle, FiClock,
  FiMapPin, FiAlertCircle, FiExternalLink, FiDollarSign,
  FiRefreshCw, FiShield, FiInfo, FiGift
} from 'react-icons/fi';
import { IoWalletOutline } from 'react-icons/io5';

// Map backend order to frontend shape
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOrder(raw: any) {
  return {
    id: raw._id || raw.id || '',
    orderNumber: raw.orderNumber || '',
    nft: {
      id: raw.nft?._id || raw.nft?.id || '',
      title: raw.nft?.title || 'Unknown NFT',
      image: raw.nft?.image || '',
      description: raw.nft?.description || '',
      category: raw.nft?.category || 'Digital Art',
      price: raw.nft?.price || raw.price || 0,
      type: raw.nft?.type || 'physical',
      royaltyPercent: raw.nft?.royaltyPercent || 5,
      isMinted: raw.nft?.isMinted || false,
      mintAddress: raw.nft?.mintAddress || '',
    },
    seller: raw.seller?.displayName || raw.seller?.walletAddress || 'Unknown',
    sellerAvatar: raw.seller?.avatar || '',
    buyer: raw.buyer?.displayName || raw.buyer?.walletAddress || 'Unknown',
    buyerAvatar: raw.buyer?.avatar || '',
    price: raw.price || 0,
    fees: raw.fees || {},
    status: raw.status || 'processing',
    shippingAddress: raw.shippingAddress || {},
    tracking: raw.tracking || {},
    escrow: raw.escrow || {},
    sellerNotes: raw.sellerNotes || '',
    paymentTransactionHash: raw.paymentTransactionHash || '',
    orderDate: raw.createdAt ? new Date(raw.createdAt).toLocaleDateString() : '',
    estimatedDelivery: raw.tracking?.estimatedDelivery
      ? new Date(raw.tracking.estimatedDelivery).toLocaleDateString()
      : 'TBD',
    deliveredAt: raw.deliveredAt ? new Date(raw.deliveredAt).toLocaleDateString() : null,
    cancelReason: raw.cancelReason || '',
    // Claim tracking
    nftClaimed: raw.nftClaimed || false,
    nftMintAddress: raw.nftMintAddress || '',
    // Dispute info
    dispute: raw.dispute || null,
    disputeReason: raw.disputeReason || '',
  };
}

const POLL_INTERVAL = 15000; // 15 seconds auto-refresh

const Orders: React.FC = () => {
  const wallet = useWallet();
  const { setVisible: setWalletModalVisible } = useWalletModal();

  const [orders, setOrders] = useState<ReturnType<typeof mapOrder>[]>([]);
  const [loading, setLoading] = useState(true);

  // Claim state
  const [claimingOrderId, setClaimingOrderId] = useState<string | null>(null);
  const [claimStep, setClaimStep] = useState('');
  const [claimedMints, setClaimedMints] = useState<Record<string, string>>({}); // orderId -> mintAddress

  const fetchOrders = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const token = localStorage.getItem('maybeart_token') || '';
      const data = await orderService.getMyPurchases(token);
      const items = Array.isArray(data) ? data : (data as any)?.data || [];
      setOrders(items.map(mapOrder));
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + auto-refresh every 15s
  useEffect(() => {
    fetchOrders(true);
    const interval = setInterval(() => fetchOrders(false), POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<ReturnType<typeof mapOrder> | null>(null);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeCategory, setDisputeCategory] = useState('');
  const [disputeImage, setDisputeImage] = useState<File | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Orders that are delivered but NFT not yet claimed
  const unclaimedOrders = orders.filter(o =>
    o.status === 'delivered' && !o.nftClaimed && !o.nft.isMinted && !o.nft.mintAddress && !claimedMints[o.id]
  );

  // Get status info
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'processing':
        return { label: 'Processing', color: 'text-orange-400 bg-orange-500/20', icon: FiClock };
      case 'shipped':
        return { label: 'Shipped', color: 'text-blue-400 bg-blue-500/20', icon: FiTruck };
      case 'delivered':
        return { label: 'Delivered', color: 'text-green-400 bg-green-500/20', icon: FiCheckCircle };
      case 'cancelled':
        return { label: 'Cancelled', color: 'text-red-400 bg-red-500/20', icon: FiAlertCircle };
      case 'disputed':
        return { label: 'Under Review', color: 'text-yellow-400 bg-yellow-500/20', icon: FiShield };
      default:
        return { label: status, color: 'text-gray bg-dark-200', icon: FiPackage };
    }
  };

  // Format shipping address for display
  const formatAddress = (addr: any) => {
    if (!addr || !addr.fullName) return 'No address provided';
    const parts = [addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.postalCode, addr.country].filter(Boolean);
    return `${addr.fullName}, ${parts.join(', ')}`;
  };

  // Open order details
  const openDetails = (order: ReturnType<typeof mapOrder>) => {
    setSelectedOrder(order);
    setShowDetailsModal(true);
  };

  // Handle confirm delivery - calls real API
  const confirmDelivery = async () => {
    if (!selectedOrder) return;
    setActionLoading(true);
    try {
      const token = localStorage.getItem('maybeart_token') || '';
      await orderService.confirmDelivery(selectedOrder.id, token);
      toast.success('Delivery confirmed! Escrow released. You can now claim your NFT.');
      // Update local state
      setOrders(prev => prev.map(o =>
        o.id === selectedOrder.id ? { ...o, status: 'delivered', escrow: { ...o.escrow, status: 'released' } } : o
      ));
      setShowDetailsModal(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to confirm delivery. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Claim NFT (mint after delivery)
  const handleClaimNFT = async (order: ReturnType<typeof mapOrder>) => {
    if (!wallet.connected || !wallet.publicKey) {
      toast.error('Please connect your Phantom wallet first');
      setWalletModalVisible(true);
      return;
    }

    setClaimingOrderId(order.id);
    setClaimStep('Preparing to mint your NFT...');

    try {
      // Build the full image URL
      const imageUrl = getImageUrl(order.nft.image);

      const result = await claimAuctionNFT(
        wallet,
        {
          nftTitle: order.nft.title || 'Untitled',
          nftDescription: order.nft.description || '',
          nftCategory: order.nft.category || 'Digital Art',
          nftType: 'physical',
          nftImageUrl: imageUrl,
          royaltyPercent: order.nft.royaltyPercent || 5,
        },
        (step) => setClaimStep(step)
      );

      // Save mint data to backend via claim endpoint
      const token = localStorage.getItem('maybeart_token');
      if (token) {
        try {
          await orderService.claimNFT(order.id, token, {
            mintAddress: result.mintAddress,
            signature: result.mintAddress,
            metadataUri: result.metadataUri,
            imageUri: result.imageUri,
          });
        } catch (backendErr) {
          console.error('Backend claim update failed:', backendErr);
        }
      }

      // Store the mint address for this order
      setClaimedMints(prev => ({ ...prev, [order.id]: result.mintAddress }));
      setClaimingOrderId(null);
      setClaimStep('');
      toast.success(`NFT "${order.nft.title}" claimed! It is now in your Phantom wallet.`);

      // Refresh orders
      setTimeout(() => fetchOrders(false), 2000);
    } catch (err: any) {
      setClaimingOrderId(null);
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

  // Handle open dispute
  const openDispute = () => {
    setShowDetailsModal(false);
    setDisputeCategory('');
    setDisputeReason('');
    setDisputeImage(null);
    setShowDisputeModal(true);
  };

  // Check dispute form validity
  const isDisputeValid = disputeCategory !== '' && disputeReason.trim().length >= 20;

  // Submit dispute - calls real API with optional image
  const submitDispute = async () => {
    if (!isDisputeValid) {
      toast.error('Please select an issue category and provide a detailed description (minimum 20 characters).');
      return;
    }
    if (!selectedOrder) return;
    setActionLoading(true);
    try {
      const token = localStorage.getItem('maybeart_token') || '';
      const fullReason = `[${disputeCategory}] ${disputeReason.trim()}`;
      const apiUrl = process.env.NEXT_PUBLIC_API_URL!;

      // Use FormData to send image along with dispute reason
      const formData = new FormData();
      formData.append('reason', fullReason);
      if (disputeImage) {
        formData.append('image', disputeImage);
      }

      const res = await fetch(`${apiUrl}/orders/${selectedOrder.id}/dispute`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to submit dispute');
      }

      toast.success('Dispute submitted successfully. Our team will review your case within 48 hours and contact you with the resolution.');
      setOrders(prev => prev.map(o =>
        o.id === selectedOrder.id ? { ...o, status: 'disputed' } : o
      ));
      setShowDisputeModal(false);
      setDisputeReason('');
      setDisputeCategory('');
      setDisputeImage(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to submit dispute. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Check if order's NFT is claimable (delivered, not yet minted)
  const isOrderClaimable = (order: ReturnType<typeof mapOrder>) => {
    return order.status === 'delivered' && !order.nftClaimed && !order.nft.isMinted && !order.nft.mintAddress && !claimedMints[order.id];
  };

  // Filter orders based on selected filter and search
  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== 'all') {
      if (orderFilter === 'dispute' && o.status !== 'disputed') return false;
      else if (orderFilter !== 'dispute' && o.status !== orderFilter) return false;
    }
    if (searchQuery && !o.nft.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  // Check if order's NFT has been claimed
  const isOrderClaimed = (order: ReturnType<typeof mapOrder>) => {
    return order.nftClaimed || claimedMints[order.id] || (order.nft.isMinted && order.nft.mintAddress);
  };

  return (
    <DashboardLayout title="My Orders - MaybeArt" showSearch onSearch={(q) => setSearchQuery(q)}>
      {/* Action Bar */}
      <div className="flex items-center justify-end mb-6">
        <button
          onClick={() => fetchOrders(true)}
          className="p-2 text-gray hover:text-white hover:bg-dark-200 rounded-lg transition-colors"
          title="Refresh orders"
        >
          <FiRefreshCw size={20} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-white">{orders.length}</p>
          <p className="text-sm text-gray">Total Orders</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-orange-400">
            {orders.filter(o => o.status === 'processing').length}
          </p>
          <p className="text-sm text-gray">Processing</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-blue-400">
            {orders.filter(o => o.status === 'shipped').length}
          </p>
          <p className="text-sm text-gray">Shipped</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-green-400">
            {orders.filter(o => o.status === 'delivered').length}
          </p>
          <p className="text-sm text-gray">Delivered</p>
        </div>
      </div>

      {/* Unclaimed NFTs Banner */}
      {unclaimedOrders.length > 0 && (
        <div className="bg-primary/10 border border-primary/40 rounded-xl p-5 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <FiGift className="text-primary text-2xl" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-white text-lg mb-1">
                You have {unclaimedOrders.length} unclaimed NFT{unclaimedOrders.length > 1 ? 's' : ''}!
              </p>
              <p className="text-sm text-gray mb-1">
                Your artwork has been delivered. Click &quot;Claim NFT&quot; to mint it to your Phantom wallet (~0.02 SOL gas fee).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto">
        {[
          { key: 'all', label: 'All' },
          { key: 'processing', label: 'Processing' },
          { key: 'shipped', label: 'Shipped' },
          { key: 'delivered', label: 'Delivered' },
          { key: 'dispute', label: 'Dispute' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setOrderFilter(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              orderFilter === tab.key
                ? 'bg-primary text-white'
                : 'bg-dark-100 text-gray hover:text-white border border-dark-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="text-center py-20 bg-dark-100 rounded-xl border border-dark-200">
          <FiPackage className="text-4xl text-gray mx-auto mb-4 animate-pulse" />
          <h3 className="text-xl font-semibold text-white mb-2">Loading orders...</h3>
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusInfo = getStatusInfo(order.status);
            const StatusIcon = statusInfo.icon;
            const claimable = isOrderClaimable(order);
            const claimed = isOrderClaimed(order);
            const isClaiming = claimingOrderId === order.id;
            const mintAddress = claimedMints[order.id] || order.nftMintAddress || order.nft.mintAddress;

            return (
              <div
                key={order.id}
                className={`bg-dark-100 rounded-xl border p-4 md:p-6 ${
                  claimable || isClaiming ? 'border-primary ring-1 ring-primary/30' :
                  claimed ? 'border-green-500/50' : 'border-dark-200'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  {/* Order & NFT Info */}
                  <div className="flex items-center gap-4 flex-1">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                      <Image
                        src={getImageUrl(order.nft.image)}
                        alt={order.nft.title}
                        fill
                        className="object-cover object-top"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-dark/50 to-transparent" />
                      <div className="absolute bottom-1 left-1">
                        <span className="px-1.5 py-0.5 bg-accent-gold text-dark text-[10px] font-bold rounded">
                          Physical
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-gray font-mono">#{order.orderNumber}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}>
                          <StatusIcon className="inline mr-1" size={12} />
                          {statusInfo.label}
                        </span>
                      </div>
                      <h3 className="font-semibold text-white truncate">{order.nft.title}</h3>
                      <p className="text-sm text-gray">Sold by {order.seller}</p>
                      {/* Claim status badges */}
                      {isClaiming && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-primary/20 text-primary rounded-full text-xs font-medium">
                          <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          Minting...
                        </span>
                      )}
                      {claimable && !isClaiming && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-primary/20 text-primary rounded-full text-xs font-medium">
                          <FiGift size={10} /> Unclaimed - Mint to your wallet
                        </span>
                      )}
                      {claimed && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full text-xs font-medium">
                          <FiCheckCircle size={10} /> Minted on blockchain
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Order Details */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-gray">Price</p>
                      <p className="font-bold text-white">{formatSOL(order.price)} SOL</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray">Order Date</p>
                      <p className="text-sm text-white">{order.orderDate}</p>
                    </div>
                    <div className="hidden md:block">
                      <p className="text-xs text-gray">Escrow</p>
                      <p className={`text-sm font-medium ${
                        order.escrow?.status === 'held' ? 'text-orange-400' :
                        order.escrow?.status === 'released' ? 'text-green-400' :
                        order.escrow?.status === 'refunded' ? 'text-red-400' : 'text-gray'
                      }`}>
                        {order.escrow?.status === 'held' ? 'Held in Escrow' :
                         order.escrow?.status === 'released' ? 'Released' :
                         order.escrow?.status === 'refunded' ? 'Refunded' : 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {claimable && !isClaiming ? (
                      wallet.connected ? (
                        <Button variant="primary" size="sm" onClick={() => handleClaimNFT(order)}>
                          <FiGift /> Claim NFT
                        </Button>
                      ) : (
                        <Button variant="primary" size="sm" onClick={() => setWalletModalVisible(true)}>
                          <IoWalletOutline /> Connect Wallet
                        </Button>
                      )
                    ) : isClaiming ? (
                      <Button variant="primary" size="sm" disabled>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Minting...
                      </Button>
                    ) : claimed ? (
                      <div className="flex items-center gap-2">
                        {mintAddress && (
                          <a
                            href={getExplorerUrl('address', mintAddress)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="primary" size="sm">
                              <FiExternalLink /> Explorer
                            </Button>
                          </a>
                        )}
                      </div>
                    ) : null}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openDetails(order)}
                    >
                      Details
                    </Button>
                    {order.tracking?.trackingUrl && (
                      <a href={order.tracking.trackingUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm">
                          <FiTruck /> Track
                        </Button>
                      </a>
                    )}
                  </div>
                </div>

                {/* Bottom section: Claim progress / mint info / progress bar */}
                {isClaiming ? (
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
                ) : claimed && mintAddress ? (
                  <div className="mt-4 pt-4 border-t border-dark-200">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <FiCheckCircle className="text-green-400 flex-shrink-0" />
                        <span className="text-sm text-green-400 font-medium">NFT minted to your wallet</span>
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
                ) : claimable ? (
                  <div className="mt-4 pt-4 border-t border-dark-200 flex items-center gap-2 text-sm">
                    <FiGift className="text-primary" />
                    <span className="text-primary font-medium">
                      Click &quot;Claim NFT&quot; to mint this NFT to your Phantom wallet (~0.02 SOL gas fee)
                    </span>
                  </div>
                ) : (
                  <div className="mt-4 pt-4 border-t border-dark-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-gray">Order Progress</span>
                      <span className="text-xs text-gray">{order.estimatedDelivery}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {['processing', 'shipped', 'delivered'].map((s, index) => (
                        <React.Fragment key={s}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            ['processing', 'shipped', 'delivered'].indexOf(order.status) >= index
                              ? 'bg-primary text-white'
                              : 'bg-dark-200 text-gray'
                          }`}>
                            {index === 0 && <FiPackage size={14} />}
                            {index === 1 && <FiTruck size={14} />}
                            {index === 2 && <FiCheckCircle size={14} />}
                          </div>
                          {index < 2 && (
                            <div className={`flex-1 h-1 rounded ${
                              ['processing', 'shipped', 'delivered'].indexOf(order.status) > index
                                ? 'bg-primary'
                                : 'bg-dark-200'
                            }`} />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-20 bg-dark-100 rounded-xl border border-dark-200 flex flex-col items-center justify-center">
          <FiPackage className="text-4xl text-gray mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No orders yet</h3>
          <p className="text-gray mb-6">Purchase physical artwork to see your orders here</p>
          <Link href="/gallery?type=physical">
            <Button variant="primary">
              Browse Physical Art
            </Button>
          </Link>
        </div>
      )}

      {/* Order Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Order Details"
        size="md"
      >
        {selectedOrder && (
          <div>
            {/* NFT Info */}
            <div className="flex items-center gap-4 p-4 bg-dark rounded-xl mb-6">
              <div className="relative w-20 h-20 rounded-lg overflow-hidden">
                <Image
                  src={getImageUrl(selectedOrder.nft.image)}
                  alt={selectedOrder.nft.title}
                  fill
                  className="object-cover object-top"
                />
              </div>
              <div>
                <h4 className="font-semibold text-white">{selectedOrder.nft.title}</h4>
                <p className="text-sm text-gray">by {selectedOrder.seller}</p>
                <p className="text-primary font-bold">{formatSOL(selectedOrder.price)} SOL</p>
              </div>
            </div>

            {/* Order Info */}
            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray">Order #</span>
                <span className="text-white font-mono text-sm">{selectedOrder.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">Status</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusInfo(selectedOrder.status).color}`}>
                  {getStatusInfo(selectedOrder.status).label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">Order Date</span>
                <span className="text-white">{selectedOrder.orderDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">Escrow</span>
                <span className={`text-sm font-medium ${
                  selectedOrder.escrow?.status === 'held' ? 'text-orange-400' :
                  selectedOrder.escrow?.status === 'released' ? 'text-green-400' : 'text-gray'
                }`}>
                  {selectedOrder.escrow?.status === 'held' ? 'Payment held in escrow' :
                   selectedOrder.escrow?.status === 'released' ? 'Released to seller' :
                   selectedOrder.escrow?.status === 'refunded' ? 'Refunded to your wallet' : 'N/A'}
                </span>
              </div>
              {selectedOrder.tracking?.carrier && (
                <div className="flex justify-between">
                  <span className="text-gray">Carrier</span>
                  <span className="text-white">{selectedOrder.tracking.carrier}</span>
                </div>
              )}
              {selectedOrder.tracking?.trackingNumber && (
                <div className="flex justify-between">
                  <span className="text-gray">Tracking #</span>
                  <span className="text-secondary font-mono text-sm">
                    {selectedOrder.tracking.trackingNumber}
                  </span>
                </div>
              )}
              {selectedOrder.sellerNotes && (
                <div className="flex justify-between">
                  <span className="text-gray">Seller Note</span>
                  <span className="text-white text-sm text-right max-w-[60%]">{selectedOrder.sellerNotes}</span>
                </div>
              )}
              {selectedOrder.paymentTransactionHash && (
                <div className="flex justify-between items-center">
                  <span className="text-gray">Payment TX</span>
                  <a
                    href={`https://explorer.solana.com/tx/${selectedOrder.paymentTransactionHash}?cluster=devnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-secondary text-xs hover:underline flex items-center gap-1"
                  >
                    View on Explorer <FiExternalLink size={10} />
                  </a>
                </div>
              )}
              {/* Show mint address if claimed */}
              {(selectedOrder.nftMintAddress || claimedMints[selectedOrder.id]) && (
                <div className="flex justify-between items-center">
                  <span className="text-gray">NFT Mint</span>
                  <a
                    href={getExplorerUrl('address', selectedOrder.nftMintAddress || claimedMints[selectedOrder.id])}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-green-400 text-xs hover:underline flex items-center gap-1"
                  >
                    View on Explorer <FiExternalLink size={10} />
                  </a>
                </div>
              )}
            </div>

            {/* Fee Breakdown */}
            {selectedOrder.fees?.platformFee > 0 && (
              <div className="bg-dark rounded-xl p-4 mb-4">
                <p className="text-sm text-gray mb-2 flex items-center gap-1"><FiDollarSign size={14} /> Fee Breakdown</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray">Seller (75%)</span>
                    <span className="text-white">{formatSOL(selectedOrder.fees.sellerAmount)} SOL</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Platform Fee</span>
                    <span className="text-white">{formatSOL(selectedOrder.fees.platformFee)} SOL</span>
                  </div>
                </div>
              </div>
            )}

            {/* Shipping Address */}
            <div className="bg-dark rounded-xl p-4 mb-6">
              <div className="flex items-start gap-2">
                <FiMapPin className="text-gray mt-0.5" />
                <div>
                  <p className="text-sm text-gray">Shipping Address</p>
                  <p className="text-white text-sm">{formatAddress(selectedOrder.shippingAddress)}</p>
                </div>
              </div>
            </div>

            {/* Escrow Notice */}
            {selectedOrder.escrow?.status === 'held' && (
              <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 mb-4 text-center">
                <FiClock className="text-orange-400 text-xl mx-auto mb-1" />
                <p className="text-orange-400 font-medium text-sm">Payment Held in Escrow</p>
                <p className="text-xs text-gray">
                  Your payment of {formatSOL(selectedOrder.price)} SOL is securely held until you confirm delivery
                </p>
              </div>
            )}

            {/* Actions based on status */}
            {selectedOrder.status === 'processing' && (
              <div className="bg-dark rounded-xl p-4 text-center">
                <FiClock className="text-orange-400 text-2xl mx-auto mb-2" />
                <p className="text-orange-400 font-medium">Waiting for Seller to Ship</p>
                <p className="text-sm text-gray">The seller will add tracking info once your artwork is shipped</p>
              </div>
            )}

            {selectedOrder.status === 'shipped' && (
              <div className="space-y-3">
                <Button variant="primary" fullWidth onClick={confirmDelivery} disabled={actionLoading}>
                  <FiCheckCircle /> {actionLoading ? 'Confirming...' : 'Confirm Delivery & Release Payment'}
                </Button>
                <Button variant="outline" fullWidth onClick={openDispute} disabled={actionLoading}>
                  <FiAlertCircle /> Report an Issue
                </Button>
                <p className="text-xs text-center text-gray">
                  Only confirm delivery after you have received and inspected the artwork
                </p>
              </div>
            )}

            {selectedOrder.status === 'delivered' && isOrderClaimable(selectedOrder) && (
              <div className="space-y-3">
                <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 text-center mb-3">
                  <FiGift className="text-primary text-2xl mx-auto mb-2" />
                  <p className="text-primary font-medium">Artwork Delivered - Claim Your NFT!</p>
                  <p className="text-sm text-gray">Mint this artwork as an NFT to your Phantom wallet (~0.02 SOL gas fee)</p>
                </div>
                {wallet.connected ? (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => { setShowDetailsModal(false); handleClaimNFT(selectedOrder); }}
                    disabled={claimingOrderId === selectedOrder.id}
                  >
                    <FiGift /> {claimingOrderId === selectedOrder.id ? 'Minting...' : 'Claim NFT'}
                  </Button>
                ) : (
                  <Button variant="primary" fullWidth onClick={() => setWalletModalVisible(true)}>
                    <IoWalletOutline /> Connect Wallet to Claim
                  </Button>
                )}
              </div>
            )}

            {selectedOrder.status === 'delivered' && isOrderClaimed(selectedOrder) && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <FiCheckCircle className="text-green-500 text-2xl mx-auto mb-2" />
                <p className="text-green-400 font-medium">Order Completed - NFT Claimed</p>
                <p className="text-sm text-gray">Payment released to seller. NFT is in your wallet. Enjoy your artwork!</p>
              </div>
            )}

            {selectedOrder.status === 'delivered' && !isOrderClaimable(selectedOrder) && !isOrderClaimed(selectedOrder) && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <FiCheckCircle className="text-green-500 text-2xl mx-auto mb-2" />
                <p className="text-green-400 font-medium">Order Completed</p>
                <p className="text-sm text-gray">Payment has been released to the seller. Enjoy your artwork!</p>
              </div>
            )}

            {selectedOrder.status === 'disputed' && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
                <div className="text-center mb-4">
                  <FiShield className="text-yellow-400 text-2xl mx-auto mb-2" />
                  <p className="text-yellow-400 font-medium">Dispute Under Review</p>
                  <p className="text-sm text-gray">
                    Our team is investigating your case. Your payment is held safely during this process.
                  </p>
                </div>
                {/* Show dispute details if available */}
                {selectedOrder.dispute && (
                  <div className="mt-4 border-t border-yellow-500/20 pt-4 space-y-3">
                    <div>
                      <p className="text-xs text-gray mb-1">Reason:</p>
                      <p className="text-sm text-gray-light">{selectedOrder.dispute.reason || selectedOrder.disputeReason || 'N/A'}</p>
                    </div>
                    {/* Show evidence images */}
                    {selectedOrder.dispute.evidence && selectedOrder.dispute.evidence.length > 0 && (
                      <div>
                        <p className="text-xs text-gray mb-2">Evidence:</p>
                        <div className="space-y-2">
                          {selectedOrder.dispute.evidence.map((ev: any, i: number) => (
                            <div key={i} className="bg-dark rounded-lg p-3">
                              {ev.description && <p className="text-xs text-gray-light mb-2">{ev.description}</p>}
                              {ev.fileUrl && (
                                <img
                                  src={getImageUrl(ev.fileUrl)}
                                  alt="Evidence"
                                  className="w-full max-h-48 object-contain rounded-lg"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedOrder.status === 'cancelled' && selectedOrder.escrow?.status === 'refunded' && (
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 text-center">
                <FiCheckCircle className="text-blue-400 text-2xl mx-auto mb-2" />
                <p className="text-blue-400 font-medium">Order Cancelled - Refund Issued</p>
                <p className="text-sm text-gray">
                  {selectedOrder.cancelReason || 'Your payment has been refunded to your wallet.'}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Dispute Modal */}
      <Modal
        isOpen={showDisputeModal}
        onClose={() => setShowDisputeModal(false)}
        title="Report an Issue"
        size="md"
      >
        <div>
          {/* Info box about how disputes work */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-2">
              <FiInfo className="text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="text-blue-400 font-medium mb-1">How the dispute process works:</p>
                <ol className="text-gray space-y-1 list-decimal list-inside text-xs">
                  <li>You submit a dispute with details about the issue</li>
                  <li>Our team reviews the case and contacts the seller</li>
                  <li>Both parties can provide evidence during investigation</li>
                  <li>Resolution is provided within 48 hours</li>
                  <li>If refund is approved, SOL will be sent back to your wallet</li>
                </ol>
                <p className="text-gray text-xs mt-2">
                  <strong className="text-white">Note:</strong> Since no NFT has been minted yet, a refund simply returns
                  your payment. No blockchain complications.
                </p>
              </div>
            </div>
          </div>

          <div className="mb-6 space-y-4">
            <div>
              <label className="block text-sm text-white mb-2">
                Issue Category <span className="text-red-400">*</span>
              </label>
              <select
                name="disputeCategory"
                value={disputeCategory}
                onChange={(e) => setDisputeCategory(e.target.value)}
                className="input-dark"
              >
                <option value="">Select the type of issue</option>
                <option value="Item Not Received">Item not received</option>
                <option value="Item Damaged">Item arrived damaged</option>
                <option value="Wrong Item">Wrong item received</option>
                <option value="Not As Described">Item does not match the listing description</option>
                <option value="Other">Other issue</option>
              </select>
              {!disputeCategory && (
                <p className="text-xs text-red-400 mt-1">Please select an issue category</p>
              )}
            </div>

            <div>
              <label className="block text-sm text-white mb-2">
                Describe the Problem in Detail <span className="text-red-400">*</span>
              </label>
              <textarea
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="Please describe exactly what happened. Include as much detail as possible - this helps us resolve your case faster. (minimum 20 characters)"
                rows={5}
                className="input-dark resize-none"
              />
              <div className="flex justify-between mt-1">
                {disputeReason.trim().length < 20 ? (
                  <p className="text-xs text-red-400">
                    Please provide more detail ({disputeReason.trim().length}/20 minimum characters)
                  </p>
                ) : (
                  <p className="text-xs text-green-400">Description looks good</p>
                )}
                <span className="text-xs text-gray">{disputeReason.trim().length} characters</span>
              </div>
            </div>

            <div>
              <label className="block text-sm text-white mb-2">
                Attach proof (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setDisputeImage(e.target.files?.[0] || null)}
                className="input-dark text-sm text-gray file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-dark-200 file:text-white hover:file:bg-dark-300"
              />
              {disputeImage && (
                <p className="text-xs text-green-400 mt-1">Selected: {disputeImage.name}</p>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={() => setShowDisputeModal(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={submitDispute}
              disabled={actionLoading || !isDisputeValid}
            >
              <FiShield /> {actionLoading ? 'Submitting...' : 'Submit Dispute'}
            </Button>
          </div>

          {!isDisputeValid && (
            <p className="text-xs text-center text-gray mt-3">
              Please select a category and provide a detailed description to submit
            </p>
          )}
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default Orders;

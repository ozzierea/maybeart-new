import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Image from 'next/image';
import { orderService } from '@/services/api';
import { toast } from '@/components/ui/Toast';
import { getImageUrl } from '@/lib/utils';
import { formatSOL } from '@/lib/solana';
import {
  FiPackage, FiTruck, FiCheckCircle, FiClock,
  FiMapPin, FiDollarSign, FiAlertCircle, FiSend, FiRefreshCw, FiShield, FiImage
} from 'react-icons/fi';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapSale(raw: any) {
  return {
    id: raw._id || raw.id || '',
    orderNumber: raw.orderNumber || '',
    nft: {
      title: raw.nft?.title || 'Unknown NFT',
      image: raw.nft?.image || '',
      price: raw.nft?.price || raw.price || 0,
      type: raw.nft?.type || 'physical',
    },
    buyer: raw.buyer?.displayName || raw.buyer?.walletAddress || 'Unknown',
    buyerWallet: raw.buyer?.walletAddress || '',
    price: raw.price || 0,
    fees: raw.fees || {},
    status: raw.status || 'processing',
    shippingAddress: raw.shippingAddress || {},
    tracking: raw.tracking || {},
    escrow: raw.escrow || {},
    sellerNotes: raw.sellerNotes || '',
    orderDate: raw.createdAt ? new Date(raw.createdAt).toLocaleDateString() : '',
    deliveredAt: raw.deliveredAt ? new Date(raw.deliveredAt).toLocaleDateString() : null,
    dispute: raw.dispute || null,
  };
}

const POLL_INTERVAL = 15000; // 15 seconds auto-refresh

const Sales: React.FC = () => {
  const [sales, setSales] = useState<ReturnType<typeof mapSale>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSales = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const token = localStorage.getItem('maybeart_token') || '';
      const data = await orderService.getMySales(token);
      const items = Array.isArray(data) ? data : (data as any)?.data || [];
      setSales(items.map(mapSale));
    } catch (err) {
      console.error('Failed to fetch sales:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + auto-refresh every 15s
  useEffect(() => {
    fetchSales(true);
    const interval = setInterval(() => fetchSales(false), POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchSales]);

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<ReturnType<typeof mapSale> | null>(null);
  const [showShippingModal, setShowShippingModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [salesFilter, setSalesFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Shipping form state
  const [shippingForm, setShippingForm] = useState({
    carrier: '',
    trackingNumber: '',
    trackingUrl: '',
    estimatedDelivery: '',
    sellerNotes: '',
  });

  // Check if all required shipping fields are filled
  const isShippingFormValid =
    shippingForm.carrier.trim() !== '' &&
    shippingForm.trackingNumber.trim() !== '' &&
    shippingForm.trackingUrl.trim() !== '' &&
    shippingForm.estimatedDelivery !== '' &&
    shippingForm.sellerNotes.trim() !== '';

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'processing':
        return { label: 'Awaiting Shipment', color: 'text-orange-400 bg-orange-500/20', icon: FiClock };
      case 'shipped':
        return { label: 'Shipped', color: 'text-blue-400 bg-blue-500/20', icon: FiTruck };
      case 'delivered':
        return { label: 'Delivered', color: 'text-green-400 bg-green-500/20', icon: FiCheckCircle };
      case 'cancelled':
        return { label: 'Cancelled', color: 'text-red-400 bg-red-500/20', icon: FiAlertCircle };
      case 'disputed':
        return { label: 'Disputed', color: 'text-yellow-400 bg-yellow-500/20', icon: FiAlertCircle };
      default:
        return { label: status, color: 'text-gray bg-dark-200', icon: FiPackage };
    }
  };

  const formatAddress = (addr: any) => {
    if (!addr || !addr.fullName) return 'No address provided';
    const parts = [addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.postalCode, addr.country].filter(Boolean);
    return `${addr.fullName}, ${parts.join(', ')}`;
  };

  const openDetails = (sale: ReturnType<typeof mapSale>) => {
    setSelectedSale(sale);
    setShowDetailsModal(true);
  };

  const openShippingForm = (sale: ReturnType<typeof mapSale>) => {
    setSelectedSale(sale);
    // Pre-populate estimated delivery from existing tracking data
    let existingDelivery = '';
    if (sale.tracking?.estimatedDelivery) {
      try {
        const d = new Date(sale.tracking.estimatedDelivery);
        if (!isNaN(d.getTime())) {
          existingDelivery = d.toISOString().split('T')[0];
        }
      } catch { /* ignore */ }
    }
    setShippingForm({
      carrier: sale.tracking?.carrier || '',
      trackingNumber: sale.tracking?.trackingNumber || '',
      trackingUrl: sale.tracking?.trackingUrl || '',
      estimatedDelivery: existingDelivery,
      sellerNotes: sale.sellerNotes || '',
    });
    setShowShippingModal(true);
  };

  const submitShipping = async () => {
    if (!selectedSale) return;
    if (!isShippingFormValid) {
      toast.error('Please fill in all required fields');
      return;
    }
    setActionLoading(true);
    try {
      const token = localStorage.getItem('maybeart_token') || '';
      await orderService.updateShipping(selectedSale.id, token, {
        carrier: shippingForm.carrier.trim(),
        trackingNumber: shippingForm.trackingNumber.trim(),
        trackingUrl: shippingForm.trackingUrl.trim(),
        estimatedDelivery: shippingForm.estimatedDelivery,
        sellerNotes: shippingForm.sellerNotes.trim(),
      });
      toast.success('Shipping info updated successfully! Order is now marked as shipped.');
      setSales(prev => prev.map(s =>
        s.id === selectedSale.id
          ? {
              ...s,
              status: 'shipped',
              tracking: {
                ...s.tracking,
                carrier: shippingForm.carrier,
                trackingNumber: shippingForm.trackingNumber,
                trackingUrl: shippingForm.trackingUrl,
                estimatedDelivery: shippingForm.estimatedDelivery,
              },
              sellerNotes: shippingForm.sellerNotes,
            }
          : s
      ));
      setShowShippingModal(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update shipping info. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter sales based on selected filter and search
  const filteredSales = sales.filter((s) => {
    if (salesFilter !== 'all') {
      if (salesFilter === 'active' && s.status !== 'processing') return false;
      else if (salesFilter === 'dispute' && s.status !== 'disputed') return false;
      else if (salesFilter !== 'active' && salesFilter !== 'dispute' && salesFilter !== 'all' && s.status !== salesFilter) return false;
    }
    if (searchQuery && !s.nft.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const totalEarnings = sales
    .filter(s => s.status === 'delivered')
    .reduce((sum, s) => sum + (s.fees?.sellerAmount || s.price * 0.75), 0);

  // Get minimum date for delivery estimate (tomorrow)
  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  return (
    <DashboardLayout title="My Sales - MaybeArt" showSearch onSearch={(q) => setSearchQuery(q)}>
      {/* Action Bar */}
      <div className="flex items-center justify-end mb-6">
        <button
          onClick={() => fetchSales(true)}
          className="p-2 text-gray hover:text-white hover:bg-dark-200 rounded-lg transition-colors"
          title="Refresh sales"
        >
          <FiRefreshCw size={20} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-white">{sales.length}</p>
          <p className="text-sm text-gray">Total Sales</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-orange-400">
            {sales.filter(s => s.status === 'processing').length}
          </p>
          <p className="text-sm text-gray">Need to Ship</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-blue-400">
            {sales.filter(s => s.status === 'shipped').length}
          </p>
          <p className="text-sm text-gray">Shipped</p>
        </div>
        <div className="bg-dark-100 rounded-xl p-4 border border-dark-200">
          <p className="text-2xl font-bold text-green-400">
            {formatSOL(totalEarnings)} SOL
          </p>
          <p className="text-sm text-gray">Earned (Released)</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto">
        {[
          { key: 'all', label: 'All' },
          { key: 'active', label: 'Active' },
          { key: 'shipped', label: 'Shipped' },
          { key: 'delivered', label: 'Completed' },
          { key: 'dispute', label: 'Dispute' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSalesFilter(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              salesFilter === tab.key
                ? 'bg-primary text-white'
                : 'bg-dark-100 text-gray hover:text-white border border-dark-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sales List */}
      {loading ? (
        <div className="text-center py-20 bg-dark-100 rounded-xl border border-dark-200">
          <FiTruck className="text-4xl text-gray mx-auto mb-4 animate-pulse" />
          <h3 className="text-xl font-semibold text-white mb-2">Loading sales...</h3>
        </div>
      ) : filteredSales.length > 0 ? (
        <div className="space-y-4">
          {filteredSales.map((sale) => {
            const statusInfo = getStatusInfo(sale.status);
            const StatusIcon = statusInfo.icon;

            return (
              <div
                key={sale.id}
                className={`bg-dark-100 rounded-xl border p-4 md:p-6 ${
                  sale.status === 'processing' ? 'border-orange-500/40' : 'border-dark-200'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  {/* NFT Info */}
                  <div className="flex items-center gap-4 flex-1">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                      <Image
                        src={getImageUrl(sale.nft.image)}
                        alt={sale.nft.title}
                        fill
                        className="object-cover object-top"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-gray font-mono">#{sale.orderNumber}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}>
                          <StatusIcon className="inline mr-1" size={12} />
                          {statusInfo.label}
                        </span>
                      </div>
                      <h3 className="font-semibold text-white truncate">{sale.nft.title}</h3>
                      <p className="text-sm text-gray">Buyer: {sale.buyer}</p>
                    </div>
                  </div>

                  {/* Sale Details */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-gray">Your Earnings</p>
                      <p className="font-bold text-green-400">{formatSOL(sale.fees?.sellerAmount || sale.price * 0.75)} SOL</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray">Sale Date</p>
                      <p className="text-sm text-white">{sale.orderDate}</p>
                    </div>
                    <div className="hidden md:block">
                      <p className="text-xs text-gray">Escrow</p>
                      <p className={`text-sm font-medium ${
                        sale.escrow?.status === 'held' ? 'text-orange-400' :
                        sale.escrow?.status === 'released' ? 'text-green-400' : 'text-gray'
                      }`}>
                        {sale.escrow?.status === 'held' ? 'Held' :
                         sale.escrow?.status === 'released' ? 'Released' :
                         sale.escrow?.status === 'refunded' ? 'Refunded' : 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {sale.status === 'processing' && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openShippingForm(sale)}
                      >
                        <FiSend /> Ship Now
                      </Button>
                    )}
                    {sale.status === 'shipped' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openShippingForm(sale)}
                      >
                        <FiTruck /> Update Tracking
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openDetails(sale)}
                    >
                      Details
                    </Button>
                  </div>
                </div>

                {/* Urgent notice for unshipped orders */}
                {sale.status === 'processing' && (
                  <div className="mt-3 pt-3 border-t border-dark-200">
                    <p className="text-sm text-orange-400 flex items-center gap-2">
                      <FiClock size={14} />
                      Action required: Please ship this order and add tracking information
                    </p>
                  </div>
                )}

                {/* Dispute notice with buyer's reason */}
                {sale.status === 'disputed' && (
                  <div className="mt-3 pt-3 border-t border-yellow-500/30">
                    <div className="flex items-start gap-2">
                      <FiShield className="text-yellow-400 flex-shrink-0 mt-0.5" size={14} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-yellow-400 font-medium">Buyer opened a dispute</p>
                        {sale.dispute?.reason && (
                          <p className="text-sm text-gray mt-1 line-clamp-2">{sale.dispute.reason}</p>
                        )}
                        {sale.dispute?.evidence && sale.dispute.evidence.length > 0 && (
                          <p className="text-xs text-gray mt-1">+ {sale.dispute.evidence.length} evidence image(s) attached</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-20 bg-dark-100 rounded-xl border border-dark-200 flex flex-col items-center justify-center">
          <FiTruck className="text-4xl text-gray mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No sales yet</h3>
          <p className="text-gray mb-6">When buyers purchase your physical artwork, sales will appear here</p>
        </div>
      )}

      {/* Sale Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Sale Details"
        size="md"
      >
        {selectedSale && (
          <div>
            {/* NFT Info */}
            <div className="flex items-center gap-4 p-4 bg-dark rounded-xl mb-6">
              <div className="relative w-20 h-20 rounded-lg overflow-hidden">
                <Image
                  src={getImageUrl(selectedSale.nft.image)}
                  alt={selectedSale.nft.title}
                  fill
                  className="object-cover object-top"
                />
              </div>
              <div>
                <h4 className="font-semibold text-white">{selectedSale.nft.title}</h4>
                <p className="text-sm text-gray">Buyer: {selectedSale.buyer}</p>
                <p className="text-primary font-bold">{formatSOL(selectedSale.price)} SOL</p>
              </div>
            </div>

            {/* Order Info */}
            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray">Order #</span>
                <span className="text-white font-mono text-sm">{selectedSale.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">Status</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${getStatusInfo(selectedSale.status).color}`}>
                  {getStatusInfo(selectedSale.status).label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">Your Earnings (75%)</span>
                <span className="text-green-400 font-bold">{formatSOL(selectedSale.fees?.sellerAmount || selectedSale.price * 0.75)} SOL</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">Escrow Status</span>
                <span className={`text-sm font-medium ${
                  selectedSale.escrow?.status === 'held' ? 'text-orange-400' :
                  selectedSale.escrow?.status === 'released' ? 'text-green-400' : 'text-gray'
                }`}>
                  {selectedSale.escrow?.status === 'held' ? 'Held (released when buyer confirms delivery)' :
                   selectedSale.escrow?.status === 'released' ? 'Released to your wallet' :
                   selectedSale.escrow?.status === 'refunded' ? 'Refunded to buyer' : 'N/A'}
                </span>
              </div>
            </div>

            {/* Fee Breakdown */}
            {selectedSale.fees?.platformFee > 0 && (
              <div className="bg-dark rounded-xl p-4 mb-4">
                <p className="text-sm text-gray mb-2 flex items-center gap-1"><FiDollarSign size={14} /> Fee Breakdown</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray">Your Share (75%)</span>
                    <span className="text-green-400">{formatSOL(selectedSale.fees.sellerAmount)} SOL</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray">Platform Fee (25%)</span>
                    <span className="text-white">{formatSOL(selectedSale.fees.platformFee)} SOL</span>
                  </div>
                  <div className="flex justify-between border-t border-dark-200 pt-1 mt-1">
                    <span className="text-gray">Total Price</span>
                    <span className="text-white font-bold">{formatSOL(selectedSale.price)} SOL</span>
                  </div>
                </div>
              </div>
            )}

            {/* Shipping Address */}
            <div className="bg-dark rounded-xl p-4 mb-6">
              <div className="flex items-start gap-2">
                <FiMapPin className="text-gray mt-0.5" />
                <div>
                  <p className="text-sm text-gray">Ship To</p>
                  <p className="text-white text-sm">{formatAddress(selectedSale.shippingAddress)}</p>
                  {selectedSale.shippingAddress?.phone && (
                    <p className="text-xs text-gray mt-1">Phone: {selectedSale.shippingAddress.phone}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            {selectedSale.status === 'processing' && (
              <Button variant="primary" fullWidth onClick={() => {
                setShowDetailsModal(false);
                openShippingForm(selectedSale);
              }}>
                <FiSend /> Add Shipping Info
              </Button>
            )}

            {selectedSale.status === 'delivered' && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <FiCheckCircle className="text-green-500 text-2xl mx-auto mb-2" />
                <p className="text-green-400 font-medium">Sale Completed</p>
                <p className="text-sm text-gray">Payment has been released to your wallet</p>
              </div>
            )}

            {selectedSale.status === 'disputed' && (() => {
              // Extract dispute data - handle both populated object and raw data
              const d = selectedSale.dispute && typeof selectedSale.dispute === 'object' ? selectedSale.dispute : null;
              const disputeReason = d?.reason || '';
              const disputeEvidence = d?.evidence || [];
              const disputeStatus = d?.status || 'open';
              const disputeResolution = d?.resolution || '';
              // getImageUrl handles URL construction for evidence images

              return (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
                  <div className="text-center mb-4">
                    <FiShield className="text-yellow-400 text-2xl mx-auto mb-2" />
                    <p className="text-yellow-400 font-medium">Dispute Opened by Buyer</p>
                    <p className="text-sm text-gray">Our team is reviewing this case. You will be notified of the outcome.</p>
                  </div>

                  {/* Dispute details */}
                  <div className="mt-4 border-t border-yellow-500/20 pt-4 space-y-3">
                    {/* Dispute reason */}
                    {disputeReason ? (
                      <div>
                        <p className="text-xs text-gray mb-1">Buyer&apos;s Reason:</p>
                        <p className="text-sm text-white bg-dark rounded-lg p-3">{disputeReason}</p>
                      </div>
                    ) : !d && (
                      <p className="text-sm text-gray">Dispute details are being loaded. Try refreshing the page.</p>
                    )}

                    {/* Dispute status */}
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray">Dispute Status</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        disputeStatus === 'open' ? 'text-yellow-400 bg-yellow-500/20' :
                        disputeStatus === 'resolved' ? 'text-green-400 bg-green-500/20' :
                        'text-gray bg-dark-200'
                      }`}>
                        {disputeStatus === 'open' ? 'Under Review' :
                         disputeStatus === 'resolved' ? 'Resolved' :
                         disputeStatus}
                      </span>
                    </div>

                    {/* Evidence images */}
                    {disputeEvidence.length > 0 && (
                      <div>
                        <p className="text-xs text-gray mb-2 flex items-center gap-1"><FiImage size={12} /> Evidence from Buyer:</p>
                        <div className="space-y-2">
                          {disputeEvidence.map((ev: any, i: number) => (
                            <div key={i} className="bg-dark rounded-lg p-3">
                              {ev.description && <p className="text-xs text-gray mb-2">{ev.description}</p>}
                              {ev.fileUrl && (
                                <img
                                  src={getImageUrl(ev.fileUrl)}
                                  alt="Evidence"
                                  className="w-full max-h-64 object-contain rounded-lg border border-dark-200"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Resolution */}
                    {disputeResolution && (
                      <div>
                        <p className="text-xs text-gray mb-1">Resolution:</p>
                        <p className="text-sm text-green-400 bg-dark rounded-lg p-3">{disputeResolution}</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* Shipping Update Modal */}
      <Modal
        isOpen={showShippingModal}
        onClose={() => setShowShippingModal(false)}
        title="Add Shipping Information"
        size="md"
      >
        <div>
          {selectedSale && (
            <div className="mb-6">
              {/* Ship To address */}
              <div className="bg-dark rounded-xl p-4 mb-4">
                <div className="flex items-start gap-2">
                  <FiMapPin className="text-primary mt-0.5" />
                  <div>
                    <p className="text-sm text-gray">Ship To</p>
                    <p className="text-white text-sm">{formatAddress(selectedSale.shippingAddress)}</p>
                  </div>
                </div>
              </div>

              <p className="text-sm text-gray mb-4">All fields are required. Please fill in complete shipping details before submitting.</p>

              {/* Shipping Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-white mb-1">
                    Carrier / Courier <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. FedEx, DHL, TCS, Leopards"
                    value={shippingForm.carrier}
                    onChange={(e) => setShippingForm(prev => ({ ...prev, carrier: e.target.value }))}
                    className="input-dark"
                  />
                  {!shippingForm.carrier.trim() && (
                    <p className="text-xs text-red-400 mt-1">Enter the courier/carrier name</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-white mb-1">
                    Tracking Number <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter tracking number from courier"
                    value={shippingForm.trackingNumber}
                    onChange={(e) => setShippingForm(prev => ({ ...prev, trackingNumber: e.target.value }))}
                    className="input-dark"
                  />
                  {!shippingForm.trackingNumber.trim() && (
                    <p className="text-xs text-red-400 mt-1">Enter the tracking number provided by the courier</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-white mb-1">
                    Tracking URL <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://tracking.fedex.com/..."
                    value={shippingForm.trackingUrl}
                    onChange={(e) => setShippingForm(prev => ({ ...prev, trackingUrl: e.target.value }))}
                    className="input-dark"
                  />
                  {!shippingForm.trackingUrl.trim() && (
                    <p className="text-xs text-red-400 mt-1">Paste the full tracking URL so buyer can track the shipment</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-white mb-1">
                    Estimated Delivery Date <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="date"
                    min={getMinDate()}
                    value={shippingForm.estimatedDelivery}
                    onChange={(e) => setShippingForm(prev => ({ ...prev, estimatedDelivery: e.target.value }))}
                    className="input-dark"
                  />
                  {!shippingForm.estimatedDelivery && (
                    <p className="text-xs text-red-400 mt-1">Select the expected delivery date</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-white mb-1">
                    Notes for Buyer <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    placeholder="e.g. Package shipped with extra bubble wrap protection. Handle with care."
                    value={shippingForm.sellerNotes}
                    onChange={(e) => setShippingForm(prev => ({ ...prev, sellerNotes: e.target.value }))}
                    rows={3}
                    className="input-dark resize-none"
                  />
                  {!shippingForm.sellerNotes.trim() && (
                    <p className="text-xs text-red-400 mt-1">Add a note for the buyer about the shipment</p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-row gap-3">
            <Button variant="outline" fullWidth className="h-10" onClick={() => setShowShippingModal(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              fullWidth
              className="h-10"
              onClick={submitShipping}
              disabled={actionLoading || !isShippingFormValid}
            >
              <FiTruck /> {actionLoading ? 'Submitting...' : 'Mark as Shipped'}
            </Button>
          </div>

          {!isShippingFormValid && (
            <p className="text-xs text-center text-gray mt-3">
              Please fill in all required fields to enable the submit button
            </p>
          )}
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default Sales;

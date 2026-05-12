import React, { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Link from 'next/link';
import Image from 'next/image';
import { userService, nftService, bidService, stakingService } from '@/services/api';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getImageUrl } from '@/lib/utils';
import { formatSOL } from '@/lib/solana';
import {
  FiImage, FiDollarSign, FiTrendingUp,
  FiArrowRight, FiPlus, FiGift, FiUser,
  FiShoppingBag, FiTag, FiTruck, FiRefreshCw, FiAlertTriangle
} from 'react-icons/fi';
import Button from '@/components/ui/Button';

const Dashboard: React.FC = () => {
  const { publicKey } = useWallet();
  const { connection } = useConnection();

  // E19: Stats matching My Profile exactly
  const [userStats, setUserStats] = useState({
    totalNFTs: 0,
    nftsSold: 0,
    totalEarnings: 0,
    stakedTokens: 0,
    availableTokens: 0,
  });
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [tokenBalance, setTokenBalance] = useState<number | null>(null);
  const [userNFTs, setUserNFTs] = useState<any[]>([]);
  const [userBids, setUserBids] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem('maybeart_token');
    if (!token) return;

    setRefreshing(true);
    try {
      const [stats, nfts, bids] = await Promise.all([
        userService.getStats(token),
        nftService.getMyCreated(token),
        bidService.getMyBids(token),
      ]);

      if (stats) {
        // Backend returns stats as nested object: stats.stats.nftsSold etc.
        const s = stats.stats || stats;
        setUserStats({
          totalNFTs: s.nftsCreated || s.totalNFTs || nfts?.length || 0,
          nftsSold: s.nftsSold || 0,
          totalEarnings: s.totalEarnings || s.totalSales || 0,
          stakedTokens: stats.stakedTokens || s.stakedTokens || 0,
          availableTokens: stats.availableTokens || s.availableTokens || 0,
        });
      }
      setUserNFTs(nfts || []);
      setUserBids(bids || []);

      // Fetch staking info for token balance
      stakingService.getMyInfo(token).then((data: any) => {
        if (data?.balance) {
          setUserStats(prev => ({
            ...prev,
            stakedTokens: data.balance.staked || prev.stakedTokens,
            availableTokens: data.balance.available || prev.availableTokens,
          }));
        }
      }).catch(() => {});
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // D17: Fetch wallet SOL balance
  useEffect(() => {
    if (!publicKey || !connection) return;
    connection.getBalance(publicKey).then(bal => {
      setWalletBalance(bal / LAMPORTS_PER_SOL);
    }).catch(() => {});
    // Token balance
    const tokenMint = process.env.NEXT_PUBLIC_TOKEN_MINT_ADDRESS;
    if (tokenMint) {
      import('@solana/web3.js').then(({ PublicKey: PK }) => {
        import('@solana/spl-token').then(({ getAssociatedTokenAddress, getAccount }) => {
          const mintPk = new PK(tokenMint);
          getAssociatedTokenAddress(mintPk, publicKey!).then(ata => {
            getAccount(connection, ata).then(acc => {
              setTokenBalance(Number(acc.amount) / 1e9);
            }).catch(() => setTokenBalance(0));
          }).catch(() => setTokenBalance(0));
        }).catch(() => {});
      }).catch(() => {});
    }
  }, [publicKey, connection]);

  return (
    <DashboardLayout title="Dashboard - MaybeArt">
      {/* Action Bar */}
      <div className="flex items-center justify-end mb-6">
        <button
          onClick={() => fetchData()}
          className="p-2 text-gray hover:text-white hover:bg-dark-200 rounded-lg transition-colors"
          title="Refresh dashboard"
        >
          <FiRefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Unclaimed NFTs Banner */}
      {userBids.filter(b => {
        const nft = b.auction?.nft || b.nft;
        return b.status === 'won' && nft && !nft.isMinted && !nft.mintAddress;
      }).length > 0 && (
        <div className="bg-primary/10 border border-primary/40 rounded-xl p-4 mb-6 flex items-center gap-4">
          <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <FiGift className="text-primary text-xl" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-white">You have unclaimed NFTs!</p>
            <p className="text-sm text-gray">Mint your won auction NFTs to your Phantom wallet</p>
          </div>
          <Link href="/dashboard/bids">
            <Button variant="primary" size="sm">
              Claim Now <FiArrowRight />
            </Button>
          </Link>
        </div>
      )}

      {/* E19: Stats Cards - matching My Profile stats exactly */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
          <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center mb-3">
            <FiImage className="text-lg text-primary" />
          </div>
          <p className="text-2xl font-bold text-white">{userStats.totalNFTs}</p>
          <p className="text-sm text-gray">NFT Created</p>
        </div>

        <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
          <div className="w-10 h-10 bg-secondary/20 rounded-xl flex items-center justify-center mb-3">
            <FiTag className="text-lg text-secondary" />
          </div>
          <p className="text-2xl font-bold text-white">{userStats.nftsSold}</p>
          <p className="text-sm text-gray">NFT Sold</p>
        </div>

        <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
          <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center mb-3">
            <FiDollarSign className="text-lg text-green-500" />
          </div>
          <p className="text-2xl font-bold text-white">{parseFloat((userStats.totalEarnings || 0).toFixed(2))} SOL</p>
          <p className="text-sm text-gray">Total Earnings</p>
        </div>

        <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
          <div className="w-10 h-10 bg-accent-gold/20 rounded-xl flex items-center justify-center mb-3">
            <FiDollarSign className="text-lg text-accent-gold" />
          </div>
          <p className="text-2xl font-bold text-white">{walletBalance !== null ? `${walletBalance.toFixed(4)}` : '--'}</p>
          <p className="text-sm text-gray">Wallet SOL</p>
        </div>

        <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
          <div className="w-10 h-10 bg-accent-purple/20 rounded-xl flex items-center justify-center mb-3">
            <FiTrendingUp className="text-lg text-accent-purple" />
          </div>
          <p className="text-2xl font-bold text-white">{tokenBalance !== null ? tokenBalance.toLocaleString() : (userStats.availableTokens + userStats.stakedTokens) || '--'}</p>
          <p className="text-sm text-gray">$MAYBEART</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - My NFTs Preview */}
        <div className="lg:col-span-2">
          <div className="bg-dark-100 rounded-xl border border-dark-200">
            <div className="flex items-center justify-between p-4 border-b border-dark-200">
              <h2 className="font-semibold text-white">My NFTs</h2>
              <Link href="/dashboard/my-nfts">
                <span className="text-sm text-primary hover:underline flex items-center gap-1">
                  View All <FiArrowRight />
                </span>
              </Link>
            </div>
            <div className="p-4">
              {userNFTs.length > 0 ? (
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 md:grid-cols-4 gap-4">
                  {userNFTs.slice(0, 4).map((nft) => (
                    <Link key={nft.id} href={`/nft/${nft.slug || nft.id}`}>
                      <div className="group cursor-pointer">
                        <div className="relative aspect-square rounded-xl overflow-hidden mb-2">
                          <Image
                            src={getImageUrl(nft.image)}
                            alt={nft.title}
                            fill
                            className="object-cover object-top transition-transform duration-300 group-hover:scale-110"
                          />
                          {nft.adminNote && (
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-amber-900/95 via-amber-900/80 to-transparent pt-6 pb-2 px-2">
                              <div className="flex items-center gap-1">
                                <FiAlertTriangle className="text-amber-400 flex-shrink-0" size={10} />
                                <p className="text-[10px] text-amber-200 truncate">{nft.adminNote}</p>
                              </div>
                            </div>
                          )}
                        </div>
                        <p className="text-sm font-medium text-white truncate group-hover:text-primary transition-colors">
                          {nft.title}
                        </p>
                        <p className="text-xs text-gray">{formatSOL(nft.price)} SOL</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray">
                  <FiImage className="mx-auto text-3xl mb-2 opacity-50" />
                  <p>No NFTs yet. Create your first one!</p>
                </div>
              )}

              <Link href="/dashboard/create">
                <div className="mt-4 p-4 border-2 border-dashed border-dark-200 rounded-xl hover:border-primary transition-colors flex items-center justify-center gap-2 text-gray hover:text-primary cursor-pointer">
                  <FiPlus />
                  <span>Create New NFT</span>
                </div>
              </Link>
            </div>
          </div>

          {/* E20: Active Bids */}
          <div className="bg-dark-100 rounded-xl border border-dark-200 mt-6">
            <div className="flex items-center justify-between p-4 border-b border-dark-200">
              <h2 className="font-semibold text-white">My Active Bids</h2>
              <Link href="/dashboard/bids">
                <span className="text-sm text-primary hover:underline flex items-center gap-1">
                  View All <FiArrowRight />
                </span>
              </Link>
            </div>
            <div className="divide-y divide-dark-200">
              {userBids.length > 0 ? (
                userBids.slice(0, 5).map((bid, index) => {
                  const nft = bid.auction?.nft || bid.nft;
                  const auctionId = bid.auction?._id || bid.auction;
                  const isWon = bid.status === 'won';
                  const isUnclaimed = isWon && nft && !nft.isMinted && !nft.mintAddress;

                  return (
                  <Link key={index} href={`/auction/${bid.auction?.slug || auctionId}`}>
                  <div className={`p-4 flex items-center gap-4 hover:bg-dark-200/50 transition-colors cursor-pointer ${isUnclaimed ? 'bg-primary/5' : ''}`}>
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0">
                      <Image
                        src={getImageUrl(nft?.image)}
                        alt={nft?.title || 'NFT'}
                        fill
                        className="object-cover object-top"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{nft?.title}</p>
                      <p className="text-sm text-gray">Your bid: {formatSOL(bid.myBid || bid.amount || 0)} SOL</p>
                    </div>
                    <div className="text-right">
                      {isUnclaimed ? (
                        <span className="text-sm px-3 py-1.5 rounded-lg bg-primary text-white font-semibold flex items-center gap-1">
                          <FiGift size={12} /> Claim
                        </span>
                      ) : (
                        <>
                          <span className={`text-sm px-2 py-1 rounded-full ${
                            bid.status === 'won'
                              ? 'bg-primary/20 text-primary'
                              : bid.status === 'Winning' || bid.status === 'active'
                                ? 'bg-green-500/20 text-green-400'
                                : 'bg-red-500/20 text-red-400'
                          }`}>
                            {bid.status === 'won' ? 'Won' : bid.status}
                          </span>
                          <p className="text-xs text-gray mt-1">
                            Current: {formatSOL(bid.auction?.currentBid || 0)} SOL
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                  </Link>
                  );
                })
              ) : (
                <div className="p-8 text-center text-gray">
                  <FiTrendingUp className="mx-auto text-3xl mb-2 opacity-50" />
                  <p>No active bids yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* E22: Token Balance - with proper Available/Total counts */}
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6">
            <h2 className="font-semibold text-white mb-4">$MAYBEART Balance</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray">Available</span>
                <span className="text-white font-semibold">
                  {tokenBalance !== null ? tokenBalance.toLocaleString() : userStats.availableTokens || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray">Staked</span>
                <span className="text-secondary font-semibold">{userStats.stakedTokens}</span>
              </div>
              <hr className="border-dark-200" />
              <div className="flex justify-between items-center">
                <span className="text-gray">Total</span>
                <span className="text-white font-bold">
                  {tokenBalance !== null
                    ? (tokenBalance + userStats.stakedTokens).toLocaleString()
                    : (userStats.availableTokens + userStats.stakedTokens) || 0}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <Link href="/buy-tokens">
                <Button variant="primary" size="sm" fullWidth>
                  Buy More
                </Button>
              </Link>
              <Link href="/staking">
                <Button variant="outline" size="sm" fullWidth>
                  Stake
                </Button>
              </Link>
            </div>
          </div>

          {/* E24: Quick Actions - removed Vote on Grants */}
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-4">
            <h2 className="font-semibold text-white mb-4">Quick Actions</h2>
            <div className="flex flex-col gap-2">
              <Link href="/dashboard/profile">
                <Button variant="outline" size="sm" fullWidth>
                  <FiUser /> My Profile
                </Button>
              </Link>
              <Link href="/dashboard/my-nfts">
                <Button variant="outline" size="sm" fullWidth>
                  <FiImage /> My NFTs
                </Button>
              </Link>
              <Link href="/dashboard/bids">
                <Button variant="outline" size="sm" fullWidth>
                  <FiDollarSign /> My Bids
                </Button>
              </Link>
              <Link href="/dashboard/orders">
                <Button variant="outline" size="sm" fullWidth>
                  <FiShoppingBag /> My Orders
                </Button>
              </Link>
              <Link href="/dashboard/sales">
                <Button variant="outline" size="sm" fullWidth>
                  <FiTruck /> My Sales
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;

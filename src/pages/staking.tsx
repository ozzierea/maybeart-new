import React, { useState, useEffect, useCallback } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { authService } from '@/services/api';
import { toast } from '@/components/ui/Toast';
import { STAKING_CONFIG } from '@/lib/solana';
import {
  FiLock, FiUnlock, FiInfo, FiCheckCircle, FiArrowRight,
  FiTrendingUp, FiGift, FiRefreshCw
} from 'react-icons/fi';
import { MdHowToVote } from 'react-icons/md';
import { IoWalletOutline } from 'react-icons/io5';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_URL!;

const Staking: React.FC = () => {
  const wallet = useWallet();
  const { connection } = useConnection();
  const { setVisible: setWalletModalVisible } = useWalletModal();

  // User token state (from backend)
  const [availableTokens, setAvailableTokens] = useState(0);
  const [stakedTokens, setStakedTokens] = useState(0);
  const [votingPower, setVotingPower] = useState(0);
  const [onChainBalance, setOnChainBalance] = useState<number | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);

  // Modal states
  const [isStakeModalOpen, setIsStakeModalOpen] = useState(false);
  const [isUnstakeModalOpen, setIsUnstakeModalOpen] = useState(false);
  const [stakeAmount, setStakeAmount] = useState('');
  const [unstakeAmount, setUnstakeAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Quick percentages
  const quickPercentages = [25, 50, 75, 100];

  // Calculate voting power preview
  const calculateVotingPower = (staked: number) => {
    return staked >= STAKING_CONFIG.tokensPerVote ? 1 : 0;
  };

  // Get auth token (login if needed)
  const getAuthToken = useCallback(async (): Promise<string | null> => {
    let token = localStorage.getItem('maybeart_token');
    if (token) return token;

    if (wallet.publicKey) {
      const result = await authService.walletLogin(wallet.publicKey.toBase58());
      if (result?.token) {
        localStorage.setItem('maybeart_token', result.token);
        return result.token;
      }
    }
    return null;
  }, [wallet.publicKey]);

  // Fetch user's token balances from backend
  const fetchBalances = useCallback(async () => {
    if (!wallet.connected || !wallet.publicKey) return;

    setDataLoading(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        setDataLoading(false);
        return;
      }

      // Fetch staking info from backend
      const res = await fetch(`${API_BASE}/staking/me`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;
        setAvailableTokens(data.balance?.available ?? 0);
        setStakedTokens(data.balance?.staked ?? 0);
        setVotingPower(data.votingPower ?? 0);
      } else {
        // Fallback: try token balance endpoint
        const balRes = await fetch(`${API_BASE}/tokens/balance`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          signal: AbortSignal.timeout(5000),
        });

        if (balRes.ok) {
          const balJson = await balRes.json();
          const balData = balJson.data || balJson;
          setAvailableTokens(balData.available ?? 0);
          setStakedTokens(balData.staked ?? 0);
          setVotingPower(calculateVotingPower(balData.staked ?? 0));
        }
      }
      setDataLoaded(true);
    } catch (err) {
      console.warn('Failed to fetch staking info:', err);
    } finally {
      setDataLoading(false);
    }
  }, [wallet.connected, wallet.publicKey, getAuthToken]);

  // Fetch balances when wallet connects
  useEffect(() => {
    if (wallet.connected && wallet.publicKey) {
      fetchBalances();
    } else {
      // Reset when wallet disconnects
      setAvailableTokens(0);
      setStakedTokens(0);
      setVotingPower(0);
      setOnChainBalance(null);
      setDataLoaded(false);
    }
  }, [wallet.connected, wallet.publicKey, fetchBalances]);

  // Fetch on-chain token balance (source of truth for available tokens)
  useEffect(() => {
    if (!wallet.connected || !wallet.publicKey || !connection) return;
    const tokenMint = process.env.NEXT_PUBLIC_TOKEN_MINT_ADDRESS;
    if (!tokenMint) return;

    import('@solana/web3.js').then(({ PublicKey: PK }) => {
      import('@solana/spl-token').then(({ getAssociatedTokenAddress, getAccount }) => {
        const mintPk = new PK(tokenMint);
        getAssociatedTokenAddress(mintPk, wallet.publicKey!).then(ata => {
          getAccount(connection, ata).then(acc => {
            setOnChainBalance(Number(acc.amount) / 1e9);
          }).catch(() => setOnChainBalance(0));
        }).catch(() => setOnChainBalance(0));
      }).catch(() => {});
    }).catch(() => {});
  }, [wallet.connected, wallet.publicKey, connection]);

  // Handle Stake
  const handleStake = async () => {
    const amount = parseFloat(stakeAmount);

    if (!stakeAmount || isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount > effectiveAvailable) {
      toast.error('Insufficient available tokens');
      return;
    }

    if (amount < 10) {
      toast.error('Minimum stake is 10 tokens');
      return;
    }

    setIsProcessing(true);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch(`${API_BASE}/staking/stake`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: Math.floor(amount) }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Staking failed');
      }

      const json = await res.json();
      const data = json.data || json;

      // Update local state from backend response
      setAvailableTokens(data.balance?.available ?? availableTokens - amount);
      setStakedTokens(data.balance?.staked ?? stakedTokens + amount);
      setVotingPower(data.votingPower ?? calculateVotingPower(stakedTokens + amount));

      setIsStakeModalOpen(false);
      setStakeAmount('');

      if (data.votingPower >= 1 && votingPower < 1) {
        toast.success(`${Math.floor(amount)} tokens staked! You now have voting power!`, 5000);
      } else {
        toast.success(`${Math.floor(amount)} tokens staked successfully!`);
      }
    } catch (err: any) {
      toast.error(err.message || 'Staking failed');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Unstake
  const handleUnstake = async () => {
    const amount = parseFloat(unstakeAmount);

    if (!unstakeAmount || isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount > stakedTokens) {
      toast.error('Insufficient staked tokens');
      return;
    }

    setIsProcessing(true);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch(`${API_BASE}/staking/unstake`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: Math.floor(amount) }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Unstaking failed');
      }

      const json = await res.json();
      const data = json.data || json;

      const oldVotingPower = votingPower;

      // Update local state from backend response
      setStakedTokens(data.balance?.staked ?? stakedTokens - amount);
      setAvailableTokens(data.balance?.available ?? availableTokens + amount);
      setVotingPower(data.votingPower ?? calculateVotingPower(stakedTokens - amount));

      setIsUnstakeModalOpen(false);
      setUnstakeAmount('');

      if (data.votingPower < 1 && oldVotingPower >= 1) {
        toast.success(`${Math.floor(amount)} tokens unstaked. Note: You lost your voting power.`, 5000);
      } else {
        toast.success(`${Math.floor(amount)} tokens unstaked successfully!`);
      }
    } catch (err: any) {
      toast.error(err.message || 'Unstaking failed');
    } finally {
      setIsProcessing(false);
    }
  };

  // Use on-chain balance as source of truth for available tokens
  // On-chain balance represents all tokens in the wallet (available ones)
  // stakedTokens are tracked in DB only (not moved on-chain)
  const effectiveAvailable = onChainBalance !== null
    ? Math.max(onChainBalance, availableTokens)
    : availableTokens;
  const totalTokens = effectiveAvailable + stakedTokens;

  return (
    <Layout
      title="Token Staking - Earn Voting Power"
      description="Stake your $MAYBEART tokens to earn voting power and participate in platform governance. 100 tokens = 1 vote. Shape the future of MaybeArt."
      keywords={['token staking', 'NFT governance', 'voting power', 'crypto staking', 'DAO voting', 'MaybeArt token']}
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-secondary/20 rounded-full mb-4">
              <FiLock className="text-secondary" />
              <span className="text-gray-light">Staking</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Stake <span className="text-secondary">$MAYBEART</span>
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              Lock your tokens to earn voting power and participate in artist grant decisions.
              Stake 100+ tokens to unlock 1 vote.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 bg-dark">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Wallet Not Connected */}
          {!wallet.connected ? (
            <div className="max-w-lg mx-auto bg-dark-100 rounded-2xl p-8 border border-dark-200 text-center">
              <div className="w-20 h-20 mx-auto mb-6 bg-secondary/20 rounded-full flex items-center justify-center">
                <IoWalletOutline className="text-4xl text-secondary" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Connect Your Wallet</h2>
              <p className="text-gray mb-6">
                Connect your Solana wallet to view your token balance and stake $MAYBEART tokens for voting power.
              </p>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => setWalletModalVisible(true)}
              >
                <IoWalletOutline />
                Connect Wallet
              </Button>
              <div className="mt-6 text-left bg-dark rounded-xl p-4">
                <p className="text-sm text-gray mb-2">How it works:</p>
                <ul className="text-sm text-gray space-y-1">
                  <li>1. Connect wallet & buy tokens on <Link href="/buy-tokens" className="text-primary hover:underline">Buy Tokens</Link> page</li>
                  <li>2. Come here and stake your tokens</li>
                  <li>3. Stake 100+ tokens = 1 voting power</li>
                  <li>4. Vote on artist grants</li>
                </ul>
              </div>
            </div>
          ) : (
            <>
              {/* Loading State */}
              {dataLoading && !dataLoaded ? (
                <div className="text-center py-12">
                  <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
                  <p className="text-gray">Loading your token balances...</p>
                </div>
              ) : (
                <>
                  {/* O68: Refresh button */}
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-white">Your Staking Overview</h2>
                    <button
                      onClick={() => fetchBalances()}
                      className="flex items-center gap-2 px-3 py-1.5 bg-dark-100 border border-dark-200 rounded-lg text-sm text-gray hover:text-white hover:border-primary transition-colors"
                    >
                      <FiRefreshCw className={dataLoading ? 'animate-spin' : ''} size={14} />
                      Refresh
                    </button>
                  </div>

                  {/* Stats Overview */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                          <FiGift className="text-primary" />
                        </div>
                        <span className="text-sm text-gray">Available</span>
                      </div>
                      <p className="text-2xl font-bold text-white">{effectiveAvailable.toLocaleString()}</p>
                      <p className="text-xs text-gray">$MAYBEART</p>
                    </div>

                    <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-secondary/20 rounded-lg flex items-center justify-center">
                          <FiLock className="text-secondary" />
                        </div>
                        <span className="text-sm text-gray">Staked</span>
                      </div>
                      <p className="text-2xl font-bold text-white">{stakedTokens.toLocaleString()}</p>
                      <p className="text-xs text-gray">$MAYBEART</p>
                    </div>

                    <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-accent-purple/20 rounded-lg flex items-center justify-center">
                          <MdHowToVote className="text-accent-purple" />
                        </div>
                        <span className="text-sm text-gray">Voting Power</span>
                      </div>
                      <p className="text-2xl font-bold text-white">{votingPower}</p>
                      <p className="text-xs text-gray">{votingPower > 0 ? 'Vote Active' : 'Need 100+ staked'}</p>
                    </div>

                    <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-accent-gold/20 rounded-lg flex items-center justify-center">
                          <FiTrendingUp className="text-accent-gold" />
                        </div>
                        <span className="text-sm text-gray">Total Tokens</span>
                      </div>
                      <p className="text-2xl font-bold text-white">{totalTokens.toLocaleString()}</p>
                      <p className="text-xs text-gray">
                        <button
                          onClick={fetchBalances}
                          className="text-primary hover:underline flex items-center gap-1"
                        >
                          <FiRefreshCw className="text-xs" /> Refresh
                        </button>
                      </p>
                    </div>
                  </div>

                  {/* No tokens message */}
                  {totalTokens === 0 && dataLoaded && (
                    <div className="bg-dark-100 rounded-2xl p-8 border border-dark-200 text-center mb-8">
                      <div className="w-16 h-16 mx-auto mb-4 bg-orange-500/20 rounded-full flex items-center justify-center">
                        <FiInfo className="text-2xl text-orange-500" />
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2">No Tokens Yet</h3>
                      <p className="text-gray mb-6">
                        You don&apos;t have any $MAYBEART tokens yet. Buy some tokens first, then come back to stake them.
                      </p>
                      <Link href="/buy-tokens">
                        <Button variant="primary" size="lg">
                          <FiArrowRight />
                          Buy $MAYBEART Tokens
                        </Button>
                      </Link>
                    </div>
                  )}

                  <div className="grid lg:grid-cols-2 gap-8">
                    {/* Stake Card */}
                    <div className="bg-dark-100 rounded-2xl p-6 border border-dark-200">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-secondary/20 rounded-xl flex items-center justify-center">
                          <FiLock className="text-xl text-secondary" />
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-white">Stake Tokens</h2>
                          <p className="text-sm text-gray">Lock tokens to earn voting power</p>
                        </div>
                      </div>

                      <div className="bg-dark rounded-xl p-4 mb-6">
                        <div className="flex justify-between mb-2">
                          <span className="text-gray">Available to stake</span>
                          <span className="text-white font-semibold">{effectiveAvailable.toLocaleString()} $MAYBEART</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray">Staking type</span>
                          <span className="text-green-500 font-semibold">Governance (Voting)</span>
                        </div>
                      </div>

                      {/* Progress to voting */}
                      {stakedTokens < 100 && (
                        <div className="mb-6">
                          <div className="flex justify-between text-sm mb-2">
                            <span className="text-gray">Progress to voting power</span>
                            <span className="text-white">{stakedTokens}/100</span>
                          </div>
                          <div className="h-2 bg-dark rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all"
                              style={{ width: `${Math.min((stakedTokens / 100) * 100, 100)}%` }}
                            />
                          </div>
                          <p className="text-xs text-gray mt-2">
                            {stakedTokens > 0
                              ? `Stake ${100 - stakedTokens} more tokens to unlock voting`
                              : 'Stake 100 tokens to get 1 voting power'
                            }
                          </p>
                        </div>
                      )}

                      {stakedTokens >= 100 && (
                        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-6">
                          <p className="text-green-400 flex items-center gap-2">
                            <FiCheckCircle />
                            You have voting power! Visit Grants to vote.
                          </p>
                        </div>
                      )}

                      <Button
                        variant="primary"
                        size="lg"
                        fullWidth
                        onClick={() => setIsStakeModalOpen(true)}
                        disabled={effectiveAvailable === 0}
                      >
                        <FiLock />
                        Stake Tokens
                      </Button>

                      {effectiveAvailable === 0 && (
                        <Link href="/buy-tokens">
                          <p className="text-center text-primary text-sm mt-3 hover:underline cursor-pointer">
                            Buy more tokens
                          </p>
                        </Link>
                      )}
                    </div>

                    {/* Unstake Card */}
                    <div className="bg-dark-100 rounded-2xl p-6 border border-dark-200">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
                          <FiUnlock className="text-xl text-orange-500" />
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-white">Unstake Tokens</h2>
                          <p className="text-sm text-gray">Withdraw your staked tokens</p>
                        </div>
                      </div>

                      <div className="bg-dark rounded-xl p-4 mb-6">
                        <div className="flex justify-between mb-2">
                          <span className="text-gray">Currently staked</span>
                          <span className="text-white font-semibold">{stakedTokens.toLocaleString()} $MAYBEART</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray">Unstaking period</span>
                          <span className="text-white font-semibold">Instant</span>
                        </div>
                      </div>

                      {/* Warning if will lose voting power */}
                      {stakedTokens >= 100 && stakedTokens < 200 && (
                        <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 mb-6">
                          <p className="text-sm text-orange-400 flex items-start gap-2">
                            <FiInfo className="mt-0.5 flex-shrink-0" />
                            Unstaking below 100 tokens will remove your voting power
                          </p>
                        </div>
                      )}

                      <Button
                        variant="secondary"
                        size="lg"
                        fullWidth
                        onClick={() => setIsUnstakeModalOpen(true)}
                        disabled={stakedTokens === 0}
                      >
                        <FiUnlock />
                        Unstake Tokens
                      </Button>
                    </div>
                  </div>

                  {/* How Staking Works */}
                  <div className="mt-12 bg-dark-100 rounded-2xl p-8 border border-dark-200">
                    <h2 className="text-2xl font-bold text-white text-center mb-8">
                      How <span className="text-secondary">Staking</span> Works
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 bg-primary/20 rounded-2xl flex items-center justify-center">
                          <FiLock className="text-2xl text-primary" />
                        </div>
                        <h3 className="font-semibold text-white mb-2">1. Stake Tokens</h3>
                        <p className="text-sm text-gray">
                          Lock your $MAYBEART tokens in the staking contract. Minimum 10 tokens.
                        </p>
                      </div>
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 bg-secondary/20 rounded-2xl flex items-center justify-center">
                          <MdHowToVote className="text-2xl text-secondary" />
                        </div>
                        <h3 className="font-semibold text-white mb-2">2. Get Voting Power</h3>
                        <p className="text-sm text-gray">
                          Stake 100+ tokens to receive 1 vote. Maximum 1 vote per wallet regardless of amount.
                        </p>
                      </div>
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 bg-accent-gold/20 rounded-2xl flex items-center justify-center">
                          <FiGift className="text-2xl text-accent-gold" />
                        </div>
                        <h3 className="font-semibold text-white mb-2">3. Vote on Grants</h3>
                        <p className="text-sm text-gray">
                          Use your voting power to support emerging artists in the $5,000 grant program.
                        </p>
                      </div>
                    </div>

                    <div className="text-center mt-8">
                      <Link href="/grants">
                        <Button variant="outline">
                          Go to Grants
                          <FiArrowRight />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* Stake Modal */}
      <Modal
        isOpen={isStakeModalOpen}
        onClose={() => {
          setIsStakeModalOpen(false);
          setStakeAmount('');
        }}
        title="Stake Tokens"
        size="md"
      >
        <div>
          <div className="bg-dark rounded-xl p-4 mb-6">
            <div className="flex justify-between">
              <span className="text-gray">Available Balance</span>
              <span className="text-white font-semibold">{effectiveAvailable.toLocaleString()} $MAYBEART</span>
            </div>
          </div>

          {/* Amount Input */}
          <div className="mb-4">
            <label className="block text-sm text-gray mb-2">Amount to Stake</label>
            <div className="relative">
              <input
                type="number"
                value={stakeAmount}
                onChange={(e) => setStakeAmount(e.target.value)}
                placeholder="Enter amount (min 10)"
                min="10"
                max={effectiveAvailable}
                className="input-dark text-xl font-bold pr-32"
              />
              <button
                onClick={() => setStakeAmount(effectiveAvailable.toString())}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-primary text-sm font-semibold hover:text-primary-light"
              >
                MAX
              </button>
            </div>
          </div>

          {/* Quick Percentages */}
          <div className="grid grid-cols-4 gap-2 mb-6">
            {quickPercentages.map((pct) => (
              <button
                key={pct}
                onClick={() => setStakeAmount(Math.floor(effectiveAvailable * (pct / 100)).toString())}
                className="py-2 bg-dark-200 hover:bg-dark-300 rounded-lg text-sm text-white transition-colors"
              >
                {pct}%
              </button>
            ))}
          </div>

          {/* Voting Power Preview */}
          {stakeAmount && parseFloat(stakeAmount) > 0 && (
            <div className="bg-dark rounded-xl p-4 mb-6">
              <p className="text-sm text-gray mb-2">After staking:</p>
              <div className="flex justify-between">
                <span className="text-gray">New staked total</span>
                <span className="text-white">{(stakedTokens + parseFloat(stakeAmount || '0')).toLocaleString()}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray">Voting power</span>
                <span className={`font-semibold ${
                  calculateVotingPower(stakedTokens + parseFloat(stakeAmount || '0')) > 0
                    ? 'text-green-500'
                    : 'text-gray'
                }`}>
                  {calculateVotingPower(stakedTokens + parseFloat(stakeAmount || '0'))} Vote
                </span>
              </div>
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleStake}
            loading={isProcessing}
            disabled={!stakeAmount || parseFloat(stakeAmount) < 10 || parseFloat(stakeAmount) > effectiveAvailable}
          >
            {isProcessing ? 'Staking...' : 'Confirm Stake'}
          </Button>
        </div>
      </Modal>

      {/* Unstake Modal */}
      <Modal
        isOpen={isUnstakeModalOpen}
        onClose={() => {
          setIsUnstakeModalOpen(false);
          setUnstakeAmount('');
        }}
        title="Unstake Tokens"
        size="md"
      >
        <div>
          <div className="bg-dark rounded-xl p-4 mb-6">
            <div className="flex justify-between">
              <span className="text-gray">Currently Staked</span>
              <span className="text-white font-semibold">{stakedTokens.toLocaleString()} $MAYBEART</span>
            </div>
          </div>

          {/* Amount Input */}
          <div className="mb-4">
            <label className="block text-sm text-gray mb-2">Amount to Unstake</label>
            <div className="relative">
              <input
                type="number"
                value={unstakeAmount}
                onChange={(e) => setUnstakeAmount(e.target.value)}
                placeholder="Enter amount"
                min="1"
                max={stakedTokens}
                className="input-dark text-xl font-bold pr-32"
              />
              <button
                onClick={() => setUnstakeAmount(stakedTokens.toString())}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-primary text-sm font-semibold hover:text-primary-light"
              >
                MAX
              </button>
            </div>
          </div>

          {/* Quick Percentages */}
          <div className="grid grid-cols-4 gap-2 mb-6">
            {quickPercentages.map((pct) => (
              <button
                key={pct}
                onClick={() => setUnstakeAmount(Math.floor(stakedTokens * (pct / 100)).toString())}
                className="py-2 bg-dark-200 hover:bg-dark-300 rounded-lg text-sm text-white transition-colors"
              >
                {pct}%
              </button>
            ))}
          </div>

          {/* Warning */}
          {unstakeAmount && stakedTokens - parseFloat(unstakeAmount || '0') < 100 && stakedTokens >= 100 && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6">
              <p className="text-sm text-red-400 flex items-start gap-2">
                <FiInfo className="mt-0.5 flex-shrink-0" />
                Warning: This will remove your voting power!
              </p>
            </div>
          )}

          {/* Preview */}
          {unstakeAmount && parseFloat(unstakeAmount) > 0 && (
            <div className="bg-dark rounded-xl p-4 mb-6">
              <p className="text-sm text-gray mb-2">After unstaking:</p>
              <div className="flex justify-between">
                <span className="text-gray">Remaining staked</span>
                <span className="text-white">{(stakedTokens - parseFloat(unstakeAmount || '0')).toLocaleString()}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray">Voting power</span>
                <span className={`font-semibold ${
                  calculateVotingPower(stakedTokens - parseFloat(unstakeAmount || '0')) > 0
                    ? 'text-green-500'
                    : 'text-red-500'
                }`}>
                  {calculateVotingPower(stakedTokens - parseFloat(unstakeAmount || '0'))} Vote
                </span>
              </div>
            </div>
          )}

          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onClick={handleUnstake}
            loading={isProcessing}
            disabled={!unstakeAmount || parseFloat(unstakeAmount) <= 0 || parseFloat(unstakeAmount) > stakedTokens}
          >
            {isProcessing ? 'Unstaking...' : 'Confirm Unstake'}
          </Button>
        </div>
      </Modal>
    </Layout>
  );
};

export default Staking;

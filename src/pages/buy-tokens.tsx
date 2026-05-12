import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { SystemProgram, Transaction, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { PublicKey } from '@solana/web3.js';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { authService, agreementService } from '@/services/api';
import { toast } from '@/components/ui/Toast';
import { connection, PLATFORM_WALLETS, shortenAddress, getExplorerUrl } from '@/lib/solana';
import {
  FiDollarSign, FiCheckCircle, FiInfo,
  FiTrendingUp, FiShield, FiUsers, FiArrowRight, FiExternalLink,
  FiFileText, FiCheck
} from 'react-icons/fi';
import { IoWalletOutline } from 'react-icons/io5';
import { MdHowToVote } from 'react-icons/md';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_URL!;

// Token price in SOL (1 token = 0.002 SOL, 100 tokens = 0.2 SOL)
const TOKEN_PRICE_SOL = 0.002;
const BUNDLE_SIZE = 100;
const BUNDLE_PRICE = BUNDLE_SIZE * TOKEN_PRICE_SOL; // 0.2 SOL per 100 tokens

const BuyTokens: React.FC = () => {
  const wallet = useWallet();
  const { setVisible: setWalletModalVisible } = useWalletModal();

  // State
  const [tokenAmount, setTokenAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPurchaseComplete, setIsPurchaseComplete] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Agreement state
  const [tokenAgreementSigned, setTokenAgreementSigned] = useState(false);
  const [tokenSignerName, setTokenSignerName] = useState('');
  const [signingTokenAgreement, setSigningTokenAgreement] = useState(false);
  const [solBalance, setSolBalance] = useState(0);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [txSignature, setTxSignature] = useState('');
  const [progressStep, setProgressStep] = useState('');

  // Calculate costs
  const amount = parseFloat(tokenAmount) || 0;
  const solCost = amount * TOKEN_PRICE_SOL;

  // Quick buy amounts
  const quickAmounts = [100, 500, 1000, 5000];
  const minPurchase = 100;

  // Fetch SOL balance when wallet connects
  useEffect(() => {
    if (wallet.connected && wallet.publicKey) {
      setBalanceLoading(true);
      connection.getBalance(wallet.publicKey)
        .then((balance) => {
          setSolBalance(balance / LAMPORTS_PER_SOL);
          setBalanceLoading(false);
        })
        .catch(() => {
          setSolBalance(0);
          setBalanceLoading(false);
        });
    } else {
      setSolBalance(0);
    }
  }, [wallet.connected, wallet.publicKey]);

  // Auto-login when wallet connects
  useEffect(() => {
    if (wallet.connected && wallet.publicKey) {
      const existingToken = localStorage.getItem('maybeart_token');
      if (!existingToken) {
        authService.walletLogin(wallet.publicKey.toBase58())
          .then((result) => {
            if (result?.token) {
              localStorage.setItem('maybeart_token', result.token);
            }
          })
          .catch(() => { /* silent */ });
      }
    }
  }, [wallet.connected, wallet.publicKey]);

  // Handle purchase - real SOL transfer
  const handlePurchase = async () => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      toast.error('Wallet not connected');
      return;
    }

    if (!tokenAmount || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount < 100) {
      toast.error('Minimum purchase is 100 tokens');
      return;
    }

    if (!agreedToTerms) {
      toast.error('Please agree to the terms');
      return;
    }

    const totalSolNeeded = solCost + 0.001; // + gas buffer
    if (solBalance < totalSolNeeded) {
      toast.error(`Insufficient SOL balance. You need ${solCost.toFixed(4)} SOL + gas fees`);
      return;
    }

    setShowConfirmModal(false);
    setIsProcessing(true);
    setProgressStep('Building transaction...');

    try {
      // Step 1: Get auth token
      const authToken = localStorage.getItem('maybeart_token');
      if (!authToken) {
        // Try to login first
        const loginResult = await authService.walletLogin(wallet.publicKey.toBase58());
        if (loginResult?.token) {
          localStorage.setItem('maybeart_token', loginResult.token);
        } else {
          throw new Error('Please connect your wallet and try again');
        }
      }
      const token = localStorage.getItem('maybeart_token')!;

      // Step 2: Initiate purchase on backend
      setProgressStep('Initiating purchase...');
      const purchaseRes = await fetch(`${API_BASE}/tokens/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: Math.floor(amount), paymentMethod: 'crypto' }),
      });

      if (!purchaseRes.ok) {
        const errData = await purchaseRes.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to initiate purchase');
      }

      const purchaseData = await purchaseRes.json();
      const purchaseId = purchaseData.data?.purchaseId || purchaseData.purchaseId;

      // Step 3: Send SOL to platform operations wallet
      setProgressStep('Please confirm in your wallet...');

      const receiverWallet = PLATFORM_WALLETS.operations || PLATFORM_WALLETS.treasury;
      if (!receiverWallet) {
        throw new Error('Platform wallet not configured');
      }

      const lamports = Math.round(solCost * LAMPORTS_PER_SOL);
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: wallet.publicKey,
          toPubkey: new PublicKey(receiverWallet),
          lamports,
        })
      );

      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.lastValidBlockHeight = lastValidBlockHeight;
      transaction.feePayer = wallet.publicKey;

      const signed = await wallet.signTransaction(transaction);
      setProgressStep('Sending transaction...');
      const signature = await connection.sendRawTransaction(signed.serialize());

      setProgressStep('Confirming on Solana...');
      await connection.confirmTransaction(signature, 'confirmed');

      // Step 4: Complete purchase on backend
      setProgressStep('Completing purchase...');
      const completeRes = await fetch(`${API_BASE}/tokens/purchase/${purchaseId}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ transactionHash: signature }),
      });

      if (!completeRes.ok) {
        console.warn('Backend completion failed, but SOL transfer succeeded. TX:', signature);
      }

      // Step 5: Update balance
      const newBalance = await connection.getBalance(wallet.publicKey);
      setSolBalance(newBalance / LAMPORTS_PER_SOL);

      setTxSignature(signature);
      setIsProcessing(false);
      setIsPurchaseComplete(true);
      setProgressStep('');
      toast.success(`Successfully purchased ${Math.floor(amount)} $MAYBEART tokens!`);

    } catch (err: any) {
      setIsProcessing(false);
      setProgressStep('');

      if (err.message?.includes('User rejected')) {
        toast.error('Transaction cancelled');
      } else {
        toast.error(err.message || 'Purchase failed. Please try again.');
      }
      console.error('Purchase error:', err);
    }
  };

  // Reset state
  const resetPurchase = () => {
    setTokenAmount('');
    setIsPurchaseComplete(false);
    setAgreedToTerms(false);
    setTxSignature('');
    setTokenAgreementSigned(false);
    setTokenSignerName('');
  };

  return (
    <Layout
      title="Buy $MAYBEART Tokens - MaybeArt"
      description="Purchase $MAYBEART tokens with SOL to participate in governance, vote on grants, and support artists."
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 rounded-full mb-4">
              <span className="text-primary font-bold">$MAYBEART</span>
              <span className="text-gray-light">Token</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Buy <span className="text-primary">$MAYBEART</span> Tokens
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              Join the MaybeArt community. Purchase tokens with SOL to vote on artist grants,
              participate in governance, and support the creative ecosystem.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 bg-dark">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Left - Token Info */}
            <div>
              {/* Token Stats */}
              <div className="bg-dark-100 rounded-2xl p-6 border border-dark-200 mb-6">
                <h2 className="text-xl font-bold text-white mb-6">Token Information</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-dark rounded-xl p-4">
                    <p className="text-sm text-gray mb-1">100 Tokens</p>
                    <p className="text-2xl font-bold text-primary">{BUNDLE_PRICE} SOL</p>
                  </div>
                  <div className="bg-dark rounded-xl p-4">
                    <p className="text-sm text-gray mb-1">Min Purchase</p>
                    <p className="text-2xl font-bold text-white">100 tokens</p>
                  </div>
                  <div className="bg-dark rounded-xl p-4">
                    <p className="text-sm text-gray mb-1">Per Token</p>
                    <p className="text-2xl font-bold text-white">{TOKEN_PRICE_SOL} SOL</p>
                  </div>
                  <div className="bg-dark rounded-xl p-4">
                    <p className="text-sm text-gray mb-1">Payment</p>
                    <p className="text-2xl font-bold text-white">SOL</p>
                  </div>
                </div>
              </div>

              {/* Why Buy */}
              <div className="bg-dark-100 rounded-2xl p-6 border border-dark-200">
                <h2 className="text-xl font-bold text-white mb-6">Why Buy $MAYBEART?</h2>
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <MdHowToVote className="text-xl text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white mb-1">Governance Voting</h3>
                      <p className="text-sm text-gray">Stake 100+ tokens to vote on artist grants and platform decisions</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-secondary/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FiUsers className="text-xl text-secondary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white mb-1">Support Artists</h3>
                      <p className="text-sm text-gray">Your participation funds $5,000 grants for emerging artists</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-accent-purple/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FiTrendingUp className="text-xl text-accent-purple" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white mb-1">Platform Growth</h3>
                      <p className="text-sm text-gray">Token value grows with platform success and trading volume</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-accent-gold/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FiShield className="text-xl text-accent-gold" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white mb-1">Secure & Transparent</h3>
                      <p className="text-sm text-gray">Built on Solana blockchain with full transparency</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right - Purchase Form */}
            <div>
              {/* Wallet Not Connected */}
              {!wallet.connected ? (
                <div className="bg-dark-100 rounded-2xl p-8 border border-dark-200 text-center">
                  <div className="w-20 h-20 mx-auto mb-6 bg-primary/20 rounded-full flex items-center justify-center">
                    <IoWalletOutline className="text-4xl text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-2">Connect Your Wallet</h2>
                  <p className="text-gray mb-6">
                    Connect your Solana wallet (Phantom or Solflare) to purchase $MAYBEART tokens with SOL.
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
                  <p className="text-xs text-gray mt-4">
                    Make sure you are on <span className="text-primary">Solana Devnet</span> for testing
                  </p>
                </div>
              ) : isPurchaseComplete ? (
                /* Success State */
                <div className="bg-dark-100 rounded-2xl p-8 border border-dark-200 text-center">
                  <div className="w-20 h-20 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
                    <FiCheckCircle className="text-4xl text-green-500" />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-2">Purchase Complete!</h2>
                  <p className="text-gray mb-6">
                    You have successfully purchased <span className="text-primary font-bold">{Math.floor(amount)} $MAYBEART</span> tokens
                  </p>

                  <div className="bg-dark rounded-xl p-4 mb-6 text-left">
                    <div className="flex justify-between mb-2">
                      <span className="text-gray">Tokens Purchased</span>
                      <span className="text-white font-semibold">{Math.floor(amount)} $MAYBEART</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray">Total Paid</span>
                      <span className="text-white font-semibold">{solCost.toFixed(4)} SOL</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray">Voting Power</span>
                      <span className="text-primary font-semibold">
                        {amount >= 100 ? '1 Vote (stake to activate)' : 'Stake 100+ for voting'}
                      </span>
                    </div>
                    {txSignature && (
                      <div className="flex justify-between">
                        <span className="text-gray">Transaction</span>
                        <a
                          href={getExplorerUrl('tx', txSignature)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-1 text-sm"
                        >
                          View on Explorer <FiExternalLink />
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <Button variant="outline" fullWidth onClick={resetPurchase}>
                      Buy More
                    </Button>
                    <Link href="/staking" className="flex-1">
                      <Button variant="primary" fullWidth>
                        Stake Tokens
                        <FiArrowRight />
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                /* Purchase Form */
                <div className="bg-dark-100 rounded-2xl p-6 border border-dark-200">
                  <h2 className="text-xl font-bold text-white mb-2">Purchase Tokens with SOL</h2>

                  {/* Wallet Info */}
                  <div className="bg-dark rounded-xl p-4 mb-6">
                    <div className="flex justify-between mb-2">
                      <span className="text-gray">Connected Wallet</span>
                      <span className="text-white font-mono text-sm">
                        {wallet.publicKey ? shortenAddress(wallet.publicKey.toBase58()) : ''}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray">SOL Balance</span>
                      <span className="text-white font-semibold">
                        {balanceLoading ? 'Loading...' : `${solBalance.toFixed(4)} SOL`}
                      </span>
                    </div>
                  </div>

                  {/* Token Amount Input */}
                  <div className="mb-6">
                    <label className="block text-sm text-gray mb-2">Amount of Tokens</label>
                    <div className="relative">
                      <input
                        type="number"
                        name="tokenAmount"
                        value={tokenAmount}
                        onChange={(e) => setTokenAmount(e.target.value)}
                        placeholder="Enter amount (min 100)"
                        min="100"
                        className="input-dark text-xl font-bold pr-32"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-primary font-semibold">
                        $MAYBEART
                      </span>
                    </div>
                    {amount > 0 && amount < 100 && (
                      <p className="text-red-500 text-sm mt-2">Minimum purchase is 100 tokens</p>
                    )}
                  </div>

                  {/* Quick Amount Buttons */}
                  <div className="grid grid-cols-4 gap-2 mb-6">
                    {quickAmounts.map((qa) => (
                      <button
                        key={qa}
                        onClick={() => setTokenAmount(qa.toString())}
                        className={`py-3 rounded-xl text-sm font-semibold transition-all ${
                          tokenAmount === qa.toString()
                            ? 'bg-primary text-white'
                            : 'bg-dark-200 text-gray hover:text-white hover:bg-dark-300'
                        }`}
                      >
                        {qa.toLocaleString()}
                      </button>
                    ))}
                  </div>

                  {/* Price Breakdown */}
                  {amount >= 100 && (
                    <div className="bg-dark rounded-xl p-4 mb-6">
                      <div className="flex justify-between mb-2">
                        <span className="text-gray">{Math.floor(amount).toLocaleString()} tokens x {TOKEN_PRICE_SOL} SOL</span>
                        <span className="text-white">{solCost.toFixed(4)} SOL</span>
                      </div>
                      <div className="flex justify-between mb-2">
                        <span className="text-gray">Network fee</span>
                        <span className="text-white">~0.0001 SOL</span>
                      </div>
                      <hr className="border-dark-200 my-3" />
                      <div className="flex justify-between">
                        <span className="text-white font-semibold">Total</span>
                        <span className="text-xl font-bold text-primary">
                          {solCost.toFixed(4)} SOL
                        </span>
                      </div>
                      {solBalance > 0 && solBalance < solCost + 0.001 && (
                        <p className="text-red-500 text-sm mt-2">
                          Insufficient SOL balance
                        </p>
                      )}
                    </div>
                  )}

                  {/* Voting Power Info */}
                  {amount >= 100 && (
                    <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-6">
                      <p className="text-sm text-green-400 flex items-center gap-2">
                        <MdHowToVote />
                        With {Math.floor(amount).toLocaleString()} tokens, you can stake to get <strong>1 vote</strong> on artist grants!
                      </p>
                    </div>
                  )}

                  {/* Min purchase is 100 tokens so voting power is always included */}

                  {/* Token Purchase Agreement */}
                  {!tokenAgreementSigned ? (
                    <div className="mb-6">
                      <div className="bg-dark rounded-xl p-4 mb-3">
                        <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                          <FiFileText className="text-primary" /> Token Purchase Agreement
                        </h4>
                        <div className="max-h-40 overflow-y-auto text-xs text-gray-light leading-relaxed space-y-2 mb-3">
                          <p className="text-white font-semibold">MAYBEART LLC - Token Purchase Agreement</p>
                          <ul className="list-disc list-inside space-y-1">
                            <li>$MAYBEART is a utility token for the MaybeArt platform.</li>
                            <li>Token purchases are final and recorded on the Solana blockchain.</li>
                            <li>Tokens can be used for governance voting, staking, and platform participation.</li>
                            <li>Gas fees are non-refundable.</li>
                            <li>Token value may fluctuate; MAYBEART makes no guarantees regarding token value.</li>
                            <li>Disputes are resolved through binding arbitration in Hays County, Texas.</li>
                            <li>MAYBEART LLC liability is limited to the greater of fees paid or $1,000 USD.</li>
                          </ul>

                          <p className="text-white font-semibold mt-2">Binding Arbitration & Class Action Waiver</p>
                          <p>Any dispute shall be resolved exclusively through binding arbitration administered by the AAA. Users waive the right to trial by jury and agree not to participate in class actions.</p>

                          <p className="text-white font-semibold mt-2">Limitation of Liability</p>
                          <p>MAYBEART LLC shall not be liable for indirect, incidental, consequential, or punitive damages. Total liability shall not exceed the greater of: (A) fees paid in the disputed transaction; or (B) $1,000 USD.</p>
                        </div>

                        {/* Signature */}
                        <div className="space-y-2">
                          <div>
                            <label className="block text-xs text-gray mb-1">Type your full name to sign *</label>
                            <input
                              type="text"
                              name="tokenSignerName"
                              value={tokenSignerName}
                              onChange={(e) => setTokenSignerName(e.target.value)}
                              placeholder="Your full legal name"
                              className="w-full px-3 py-2 bg-dark-100 border border-dark-200 rounded-lg text-white text-sm placeholder-gray focus:border-primary focus:outline-none"
                            />
                          </div>
                          <p className="text-xs text-gray">
                            Wallet: <span className="font-mono text-white">{wallet.publicKey?.toBase58()?.slice(0, 8)}...{wallet.publicKey?.toBase58()?.slice(-6)}</span>
                          </p>
                          <p className="text-xs text-gray">
                            Date: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="secondary"
                        fullWidth
                        onClick={async () => {
                          if (!tokenSignerName.trim()) {
                            toast.error('Please type your name to sign');
                            return;
                          }
                          const token = localStorage.getItem('maybeart_token');
                          if (!token || !wallet.publicKey) {
                            toast.error('Please connect your wallet');
                            return;
                          }
                          setSigningTokenAgreement(true);
                          try {
                            await agreementService.signTokenPurchase(token, {
                              tokenAmount: Math.floor(amount),
                              signerName: tokenSignerName,
                              signatureWallet: wallet.publicKey.toBase58(),
                            });
                            setTokenAgreementSigned(true);
                            setAgreedToTerms(true);
                            toast.success('Agreement signed!');
                          } catch (err: any) {
                            toast.error('Failed to sign agreement: ' + (err?.message || 'Unknown error'));
                          } finally {
                            setSigningTokenAgreement(false);
                          }
                        }}
                        loading={signingTokenAgreement}
                        disabled={!tokenSignerName.trim() || signingTokenAgreement || !tokenAmount || amount < 100}
                      >
                        <FiFileText /> Sign Agreement to Continue
                      </Button>
                    </div>
                  ) : (
                    <>
                      {/* Agreement signed confirmation */}
                      <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 mb-6">
                        <p className="text-xs text-green-400 font-semibold flex items-center gap-1">
                          <FiCheck /> Agreement Signed
                        </p>
                        <p className="text-xs text-gray-light mt-1">
                          Signed by {tokenSignerName} on {new Date().toLocaleDateString()}
                        </p>
                      </div>

                      {/* Purchase Button */}
                      <Button
                        variant="primary"
                        size="lg"
                        fullWidth
                        onClick={() => setShowConfirmModal(true)}
                        loading={isProcessing}
                        disabled={!tokenAmount || amount < 100 || !agreedToTerms || isProcessing || (solBalance > 0 && solBalance < solCost + 0.001)}
                      >
                        <IoWalletOutline />
                        {isProcessing ? progressStep || 'Processing...' : `Buy ${amount >= 100 ? Math.floor(amount).toLocaleString() : ''} Tokens for ${amount >= 100 ? solCost.toFixed(4) : '0'} SOL`}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Confirm Modal */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Confirm Purchase"
        size="sm"
      >
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-primary/20 rounded-full flex items-center justify-center">
            <FiDollarSign className="text-3xl text-primary" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">
            Purchase {Math.floor(amount).toLocaleString()} $MAYBEART
          </h3>
          <p className="text-gray mb-2">
            You will pay <span className="text-primary font-bold">{solCost.toFixed(4)} SOL</span> from your wallet
          </p>
          <p className="text-xs text-gray mb-6">
            SOL will be sent to the platform wallet. Your Phantom wallet will ask for confirmation.
          </p>

          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={() => setShowConfirmModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" fullWidth onClick={handlePurchase} loading={isProcessing}>
              Confirm & Pay
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default BuyTokens;

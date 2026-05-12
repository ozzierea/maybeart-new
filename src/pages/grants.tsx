import React, { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/layout/Layout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Image from 'next/image';
import Link from 'next/link';
import type { GrantApplicant } from '@/data/dummyData';
import { grantService, stakingService } from '@/services/api';
import { useWallet } from '@solana/wallet-adapter-react';
import { toast } from '@/components/ui/Toast';
import { 
  FiInfo, FiCheckCircle, FiArrowRight, FiClock,
  FiDollarSign, FiUsers, FiAward, FiAlertCircle
} from 'react-icons/fi';
import { MdVerified, MdHowToVote } from 'react-icons/md';
import { getImageUrl } from '@/lib/utils';

// Map backend application to frontend GrantApplicant format
const mapApplicationToApplicant = (app: any): GrantApplicant => ({
  id: app._id || app.id,
  artist: {
    id: app.applicant?._id || app.applicant?.id || '',
    name: app.applicant?.displayName || app.applicant?.name || 'Unknown Artist',
    avatar: app.applicant?.avatar || '',
    walletAddress: app.applicant?.walletAddress || '',
    verified: app.applicant?.isVerified || false,
    totalSales: 0,
  },
  projectTitle: app.title || 'Untitled Project',
  description: app.description || app.fundingPurpose || '',
  amountRequested: app.fundedAmount || app.requestedAmount || 0,
  votes: app.votes || 0,
  isWinner: app.status === 'winner',
});

const Grants: React.FC = () => {
  const { publicKey } = useWallet();
  const [activeRound, setActiveRound] = useState<any>(null);
  const [roundLoading, setRoundLoading] = useState(true);
  const [grantApplicants, setGrantApplicants] = useState<GrantApplicant[]>([]);

  // Fetch staking data for voting power
  const [hasVotingPower, setHasVotingPower] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [votedFor, setVotedFor] = useState<string | null>(null);

  // P72: Fetch applicants (reusable for initial load + polling)
  const refreshApplicants = useCallback(async (roundId: string) => {
    try {
      const rawApps = await grantService.getApplicants(roundId);
      const apps = Array.isArray(rawApps) ? rawApps : [];
      const mapped = apps.map(mapApplicationToApplicant);
      setGrantApplicants(mapped);
      setApplicants(mapped);
    } catch {
      // Silent fail on poll
    }
  }, []);

  useEffect(() => {
    const fetchRound = async () => {
      setRoundLoading(true);
      try {
        const round = await grantService.getActiveRound();
        setActiveRound(round);
        if (round && round._id) {
          await refreshApplicants(round._id);
        }
      } catch (err) {
        console.error('Failed to fetch grant round:', err);
      } finally {
        setRoundLoading(false);
      }
    };
    fetchRound();
  }, [refreshApplicants]);

  // P72: Poll for real-time vote updates every 15 seconds
  useEffect(() => {
    if (!activeRound?._id) return;
    const interval = setInterval(() => refreshApplicants(activeRound._id), 15000);
    return () => clearInterval(interval);
  }, [activeRound, refreshApplicants]);

  // Fetch user staking info for voting power
  useEffect(() => {
    if (!publicKey) return;
    const token = localStorage.getItem('maybeart_token');
    if (!token) return;
    stakingService.getMyInfo(token).then((data: any) => {
      // Backend returns { balance: { staked }, votingPower, canVote }
      if (data && (data.canVote || data.votingPower >= 1 || data.balance?.staked >= 100)) {
        setHasVotingPower(true);
      }
    });
  }, [publicKey]);

  // Fetch user's existing vote in this round (persists after refresh)
  useEffect(() => {
    if (!publicKey || !activeRound?._id) return;
    const token = localStorage.getItem('maybeart_token');
    if (!token) return;
    grantService.getMyVote(activeRound._id, token).then((data: any) => {
      if (data && data.hasVoted) {
        setHasVoted(true);
        const votedAppId = data.votedFor?._id || data.votedFor?.id || null;
        setVotedFor(votedAppId);
      }
    });
  }, [publicKey, activeRound]);

  // Computed from active round
  const grantAmount = activeRound?.fundingAmount || 0;
  const currentBalance = activeRound?.currentBalance || 0;
  const fundProgress = grantAmount > 0 ? (currentBalance / grantAmount) * 100 : 0;
  const daysRemaining = activeRound?.votingEndDate
    ? Math.max(0, Math.ceil((new Date(activeRound.votingEndDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;
  const isVotingClosed = activeRound?.status === 'completed' || activeRound?.status === 'cancelled';

  // Applicants state (with vote counts)
  const [applicants, setApplicants] = useState<GrantApplicant[]>([]);

  // Modal states
  const [isVoteModalOpen, setIsVoteModalOpen] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState<typeof grantApplicants[0] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [voteSuccess, setVoteSuccess] = useState(false);

  // Handle vote click
  const handleVoteClick = (applicant: typeof grantApplicants[0]) => {
    if (!hasVotingPower) {
      toast.error('You need to stake 100+ tokens to vote!', 4000);
      return;
    }

    if (hasVoted) {
      toast.error('You have already voted in this round!', 4000);
      return;
    }

    setSelectedApplicant(applicant);
    setIsVoteModalOpen(true);
  };

  // Handle vote confirm
  const handleConfirmVote = async () => {
    if (!selectedApplicant) return;

    const token = localStorage.getItem('maybeart_token');
    if (!token) {
      toast.error('Please log in to vote', 4000);
      return;
    }

    setIsProcessing(true);

    try {
      const result = await grantService.voteForApplication(selectedApplicant.id, token);

      // Update vote count with real data from backend
      const newVotes = result?.votes ?? selectedApplicant.votes + 1;
      setApplicants(prev => prev.map(a =>
        a.id === selectedApplicant.id
          ? { ...a, votes: newVotes }
          : a
      ));

      // Update user vote state
      setHasVoted(true);
      setVotedFor(selectedApplicant.id);
      setVoteSuccess(true);

      toast.success(`Vote submitted for ${selectedApplicant.artist.name}!`, 5000);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit vote', 4000);
    } finally {
      setIsProcessing(false);
    }
  };

  // Close modal and reset
  const closeModal = () => {
    setIsVoteModalOpen(false);
    setVoteSuccess(false);
    setSelectedApplicant(null);
  };

  // Sort applicants by votes (descending)
  const sortedApplicants = [...applicants].sort((a, b) => b.votes - a.votes);
  const leadingApplicant = sortedApplicants.length > 0 ? sortedApplicants[0] : null;
  const totalVotes = applicants.reduce((sum, a) => sum + a.votes, 0);

  return (
    <Layout
      title="Artist Grants - Support Emerging Creators"
      description="Support emerging artists through community-funded grants. Vote for your favorite artists and help them kickstart their career. 10% of sales fund grants."
      keywords={['artist grants', 'NFT grants', 'support artists', 'community voting', 'emerging artists', 'art funding']}
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent-gold/20 rounded-full mb-4">
              <FiAward className="text-accent-gold" />
              <span className="text-gray-light">Community Grants</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Artist <span className="text-accent-gold">Grant</span> Program
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              10% of every sale goes to the grant fund. Community members vote to award
              grants to emerging artists every month.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 bg-dark">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Loading State */}
          {roundLoading && (
            <div className="bg-dark-100 rounded-2xl p-12 border border-dark-200 text-center mb-8">
              <div className="animate-spin w-10 h-10 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-gray">Loading grant round...</p>
            </div>
          )}

          {/* No Active Round - Empty State */}
          {!roundLoading && !activeRound && (
            <div className="bg-dark-100 rounded-2xl p-12 border border-dark-200 text-center mb-8">
              <div className="w-20 h-20 mx-auto mb-6 bg-accent-gold/10 rounded-full flex items-center justify-center">
                <FiAward className="text-4xl text-accent-gold" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">No Active Grant Round</h2>
              <p className="text-gray max-w-lg mx-auto mb-6">
                There is no active grant round at the moment. New rounds are created when the grant fund reaches its goal. Check back soon!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto">
                <div className="bg-dark rounded-xl p-4 text-center">
                  <p className="text-sm text-gray mb-1">How it works</p>
                  <p className="text-white font-semibold">10% of sales</p>
                  <p className="text-xs text-gray">fund the grants</p>
                </div>
                <div className="bg-dark rounded-xl p-4 text-center">
                  <p className="text-sm text-gray mb-1">Stake tokens</p>
                  <p className="text-white font-semibold">100+ tokens</p>
                  <p className="text-xs text-gray">to get voting power</p>
                </div>
                <div className="bg-dark rounded-xl p-4 text-center">
                  <p className="text-sm text-gray mb-1">Community</p>
                  <p className="text-white font-semibold">Votes decide</p>
                  <p className="text-xs text-gray">who gets the grant</p>
                </div>
              </div>
            </div>
          )}

          {/* Active Round Content */}
          {!roundLoading && activeRound && (
          <>
          {/* Round Title */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-accent-gold">{activeRound.title}</h2>
            {activeRound.description && (
              <p className="text-gray text-sm mt-1">{activeRound.description}</p>
            )}
          </div>

          {/* Fund Progress Card */}
          <div className="bg-dark-100 rounded-2xl p-6 border border-dark-200 mb-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <FiDollarSign className="text-accent-gold" />
                  <h2 className="text-xl font-bold text-white">Current Grant Fund</h2>
                </div>
                <div className="flex items-end gap-2 mb-4">
                  <span className="text-4xl font-bold text-accent-gold">
                    {currentBalance.toLocaleString()} SOL
                  </span>
                  <span className="text-gray text-lg mb-1">
                    / {grantAmount.toLocaleString()} SOL goal
                  </span>
                </div>
                
                {/* Progress Bar */}
                <div className="h-4 bg-dark rounded-full overflow-hidden mb-2">
                  <div 
                    className="h-full bg-gradient-to-r from-accent-gold to-accent-orange rounded-full transition-all duration-500"
                    style={{ width: `${fundProgress}%` }}
                  />
                </div>
                <p className="text-sm text-gray">
                  {fundProgress.toFixed(1)}% funded • 
                  <span className="text-white ml-1">{daysRemaining} days</span> remaining in this round
                </p>
              </div>

              <div className="flex flex-col items-center p-6 bg-dark rounded-xl">
                <FiClock className="text-3xl text-secondary mb-2" />
                <p className="text-sm text-gray mb-1">{isVotingClosed ? 'Voting' : 'Voting Ends In'}</p>
                <p className="text-2xl font-bold text-white">{isVotingClosed ? 'Ended' : `${daysRemaining} Days`}</p>
              </div>
            </div>
          </div>

          {/* Voting Status Banner */}
          {isVotingClosed && (
            <div className="bg-gray-500/10 border border-gray-500/30 rounded-xl p-4 mb-8 flex items-center gap-3">
              <FiClock className="text-gray-400 text-xl flex-shrink-0" />
              <div>
                <p className="font-semibold text-gray-300">Voting has ended</p>
                <p className="text-sm text-gray">This grant round is now closed. Results are final.</p>
              </div>
            </div>
          )}

          {!isVotingClosed && !hasVotingPower && (
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FiAlertCircle className="text-orange-500 text-xl flex-shrink-0" />
                <div>
                  <p className="font-semibold text-orange-400">You don't have voting power</p>
                  <p className="text-sm text-gray">Stake 100+ $MAYBEART tokens to participate in voting</p>
                </div>
              </div>
              <Link href="/staking">
                <Button variant="primary" size="sm">
                  Stake Tokens
                  <FiArrowRight />
                </Button>
              </Link>
            </div>
          )}

          {!isVotingClosed && hasVotingPower && !hasVoted && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-8 flex items-center gap-3">
              <FiCheckCircle className="text-green-500 text-xl flex-shrink-0" />
              <div>
                <p className="font-semibold text-green-400">You have 1 vote available!</p>
                <p className="text-sm text-gray">Choose an artist below to support with your vote</p>
              </div>
            </div>
          )}

          {hasVoted && (
            <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 mb-8 flex items-center gap-3">
              <MdHowToVote className="text-primary text-xl flex-shrink-0" />
              <div>
                <p className="font-semibold text-primary">You have voted in this round!</p>
                <p className="text-sm text-gray">Thank you for supporting artists. Results will be announced in {daysRemaining} days.</p>
              </div>
            </div>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-dark-100 rounded-xl p-4 text-center border border-dark-200">
              <p className="text-2xl font-bold text-white">{applicants.length}</p>
              <p className="text-sm text-gray">Applicants</p>
            </div>
            <div className="bg-dark-100 rounded-xl p-4 text-center border border-dark-200">
              <p className="text-2xl font-bold text-white">
                {applicants.reduce((sum, a) => sum + a.votes, 0)}
              </p>
              <p className="text-sm text-gray">Total Votes</p>
            </div>
            <div className="bg-dark-100 rounded-xl p-4 text-center border border-dark-200">
              <p className="text-2xl font-bold text-accent-gold">{grantAmount.toLocaleString()} SOL</p>
              <p className="text-sm text-gray">Grant Amount</p>
            </div>
            <div className="bg-dark-100 rounded-xl p-4 text-center border border-dark-200">
              <p className="text-2xl font-bold text-secondary">{daysRemaining}</p>
              <p className="text-sm text-gray">Days Left</p>
            </div>
          </div>

          {/* Winner Announcement */}
          {isVotingClosed && sortedApplicants.find(a => a.isWinner) && (
            <div className="bg-gradient-to-r from-accent-gold/10 to-accent-orange/10 border border-accent-gold/30 rounded-2xl p-6 mb-8">
              <div className="flex items-center gap-2 mb-4">
                <FiAward className="text-accent-gold text-2xl" />
                <h3 className="text-xl font-bold text-accent-gold">Winner Announced!</h3>
              </div>
              {(() => {
                const winner = sortedApplicants.find(a => a.isWinner)!;
                return (
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-accent-gold">
                      <Image
                        src={getImageUrl(winner.artist.avatar)}
                        alt={winner.artist.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-white">{winner.artist.name}</p>
                      <p className="text-primary">{winner.projectTitle}</p>
                      <p className="text-sm text-gray mt-1">
                        Won with {winner.votes} votes — Received <span className="text-accent-gold font-bold">{grantAmount.toLocaleString()} SOL</span> grant payout
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Section Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">
              Grant <span className="text-accent-gold">{isVotingClosed ? 'Results' : 'Applicants'}</span>
            </h2>
            <div className="flex items-center gap-2 text-sm text-gray">
              <FiUsers />
              <span>Sorted by votes</span>
            </div>
          </div>

          {/* Applicants List */}
          {sortedApplicants.length === 0 ? (
            <div className="bg-dark-100 rounded-2xl p-12 border border-dark-200 text-center">
              <FiUsers className="text-4xl text-gray mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Applicants Yet</h3>
              <p className="text-gray max-w-md mx-auto">
                There are no grant applicants for this round yet. Check back soon or apply if you are an artist!
              </p>
            </div>
          ) : (
          <div className="space-y-4">
            {sortedApplicants.map((applicant, index) => (
              <div 
                key={applicant.id}
                className={`bg-dark-100 rounded-xl border transition-all ${
                  applicant.isWinner
                    ? 'border-accent-gold shadow-[0_0_15px_rgba(255,215,0,0.15)]'
                    : votedFor === applicant.id
                      ? 'border-primary shadow-neon-pink'
                      : !isVotingClosed && leadingApplicant && applicant.id === leadingApplicant.id
                        ? 'border-accent-gold'
                        : 'border-dark-200 hover:border-dark-300'
                }`}
              >
                <div className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center gap-6">
                    {/* Rank & Artist Info */}
                    <div className="flex items-center gap-4 flex-1">
                      {/* Rank */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                        index === 0 
                          ? 'bg-accent-gold text-dark' 
                          : index === 1 
                            ? 'bg-gray-light text-dark'
                            : index === 2
                              ? 'bg-orange-600 text-white'
                              : 'bg-dark-200 text-white'
                      }`}>
                        {index + 1}
                      </div>

                      {/* Avatar */}
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden">
                        <Image
                          src={getImageUrl(applicant.artist.avatar)}
                          alt={applicant.artist.name}
                          fill
                          className="object-cover"
                        />
                      </div>

                      {/* Artist Info */}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-white">{applicant.artist.name}</h3>
                          {applicant.artist.verified && (
                            <MdVerified className="text-secondary" />
                          )}
                          {votedFor === applicant.id && (
                            <span className="px-2 py-0.5 bg-primary/20 text-primary text-xs rounded-full">
                              Your Vote
                            </span>
                          )}
                          {applicant.isWinner && (
                            <span className="px-2 py-0.5 bg-accent-gold/20 text-accent-gold text-xs rounded-full flex items-center gap-1">
                              <FiAward /> Winner
                            </span>
                          )}
                          {!isVotingClosed && index === 0 && !applicant.isWinner && (
                            <span className="px-2 py-0.5 bg-accent-gold/20 text-accent-gold text-xs rounded-full flex items-center gap-1">
                              Leading
                            </span>
                          )}
                        </div>
                        <p className="text-primary font-medium">{applicant.projectTitle}</p>
                        <p className="text-sm text-gray mt-1 line-clamp-2">{applicant.description}</p>
                      </div>
                    </div>

                    {/* Stats & Vote Button */}
                    <div className="flex items-center gap-6">
                      {/* Requested Amount */}
                      <div className="text-center">
                        <p className="text-sm text-gray">Requesting</p>
                        <p className="text-lg font-bold text-white">{applicant.amountRequested.toLocaleString()} SOL</p>
                      </div>

                      {/* Vote Count */}
                      <div className="text-center min-w-[80px]">
                        <p className="text-sm text-gray">Votes</p>
                        <p className="text-2xl font-bold text-accent-gold">{applicant.votes}</p>
                      </div>

                      {/* Vote Button */}
                      <div className="min-w-[120px]">
                        {isVotingClosed ? (
                          <Button variant="ghost" size="sm" fullWidth disabled>
                            Closed
                          </Button>
                        ) : votedFor === applicant.id ? (
                          <Button variant="primary" size="sm" fullWidth disabled>
                            <FiCheckCircle />
                            Voted
                          </Button>
                        ) : hasVoted ? (
                          <Button variant="ghost" size="sm" fullWidth disabled>
                            Already Voted
                          </Button>
                        ) : (
                          <Button
                            variant={hasVotingPower ? 'primary' : 'outline'}
                            size="sm"
                            fullWidth
                            onClick={() => handleVoteClick(applicant)}
                          >
                            <MdHowToVote />
                            Vote
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar (votes relative to leader) */}
                  <div className="mt-4 pt-4 border-t border-dark-200">
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <div className="h-2 bg-dark rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              index === 0 
                                ? 'bg-gradient-to-r from-accent-gold to-accent-orange' 
                                : 'bg-primary'
                            }`}
                            style={{
                              width: `${leadingApplicant && leadingApplicant.votes > 0 ? (applicant.votes / leadingApplicant.votes) * 100 : 0}%`
                            }}
                          />
                        </div>
                      </div>
                      <span className="text-sm text-gray w-16 text-right">
                        {totalVotes > 0 ? ((applicant.votes / totalVotes) * 100).toFixed(1) : '0.0'}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          )}
          </>
          )}

          {/* How It Works */}
          <div className="mt-12 bg-dark-100 rounded-2xl p-8 border border-dark-200">
            <h2 className="text-2xl font-bold text-white text-center mb-8">
              How <span className="text-accent-gold">Grants</span> Work
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-14 h-14 mx-auto mb-4 bg-primary/20 rounded-xl flex items-center justify-center">
                  <span className="text-xl font-bold text-primary">10%</span>
                </div>
                <h3 className="font-semibold text-white mb-2">Sales Contribution</h3>
                <p className="text-sm text-gray">10% of every NFT sale goes to the grant fund</p>
              </div>
              <div className="text-center">
                <div className="w-14 h-14 mx-auto mb-4 bg-secondary/20 rounded-xl flex items-center justify-center">
                  <FiUsers className="text-xl text-secondary" />
                </div>
                <h3 className="font-semibold text-white mb-2">Artists Apply</h3>
                <p className="text-sm text-gray">Artists submit proposals for how they&apos;ll use the grant</p>
              </div>
              <div className="text-center">
                <div className="w-14 h-14 mx-auto mb-4 bg-accent-purple/20 rounded-xl flex items-center justify-center">
                  <MdHowToVote className="text-xl text-accent-purple" />
                </div>
                <h3 className="font-semibold text-white mb-2">Community Votes</h3>
                <p className="text-sm text-gray">Token holders with 100+ staked tokens get 1 vote</p>
              </div>
              <div className="text-center">
                <div className="w-14 h-14 mx-auto mb-4 bg-accent-gold/20 rounded-xl flex items-center justify-center">
                  <FiAward className="text-xl text-accent-gold" />
                </div>
                <h3 className="font-semibold text-white mb-2">Grant Awarded</h3>
                <p className="text-sm text-gray">Winner receives the grant when fund reaches goal</p>
              </div>
            </div>

            {/* Voting Rules */}
            <div className="mt-8 p-4 bg-dark rounded-xl">
              <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                <FiInfo className="text-secondary" />
                Voting Rules
              </h3>
              <ul className="space-y-2 text-sm text-gray">
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  Minimum 100 $MAYBEART tokens must be staked to vote
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  Each wallet gets exactly 1 vote per grant round (regardless of token amount)
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  Votes cannot be changed once submitted
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  Grant is awarded when fund reaches its goal
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  In case of tie, grant is split equally between tied artists
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Vote Confirmation Modal */}
      <Modal
        isOpen={isVoteModalOpen}
        onClose={closeModal}
        title={voteSuccess ? 'Vote Submitted!' : 'Confirm Your Vote'}
        size="md"
      >
        {voteSuccess ? (
          /* Success State */
          <div className="text-center py-4">
            <div className="w-20 h-20 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
              <FiCheckCircle className="text-4xl text-green-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Thank you for voting! 🎉</h3>
            <p className="text-gray mb-6">
              Your vote for <span className="text-primary font-semibold">{selectedApplicant?.artist.name}</span> has been recorded.
            </p>
            
            <div className="bg-dark rounded-xl p-4 mb-6 text-left">
              <p className="text-sm text-gray mb-2">What happens next?</p>
              <ul className="text-sm text-gray-light space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  Voting continues for {daysRemaining} more days
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  Winner announced when fund reaches goal
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  You&apos;ll be notified of the results
                </li>
              </ul>
            </div>

            <Button variant="primary" fullWidth onClick={closeModal}>
              Done
            </Button>
          </div>
        ) : (
          /* Confirmation State */
          <div>
            {selectedApplicant && (
              <>
                {/* Artist Preview */}
                <div className="flex items-center gap-4 p-4 bg-dark rounded-xl mb-6">
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden">
                    <Image 
                      src={getImageUrl(selectedApplicant.artist.avatar)} 
                      alt={selectedApplicant.artist.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white flex items-center gap-2">
                      {selectedApplicant.artist.name}
                      {selectedApplicant.artist.verified && <MdVerified className="text-secondary" />}
                    </h4>
                    <p className="text-primary">{selectedApplicant.projectTitle}</p>
                    <p className="text-sm text-gray">Requesting {selectedApplicant.amountRequested.toLocaleString()} SOL</p>
                  </div>
                </div>

                {/* Project Description */}
                <div className="mb-6">
                  <p className="text-sm text-gray mb-2">Project Description:</p>
                  <p className="text-white bg-dark rounded-lg p-3">{selectedApplicant.description}</p>
                </div>

                {/* Current Votes */}
                <div className="bg-dark rounded-xl p-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-gray">Current Votes</span>
                    <span className="text-xl font-bold text-accent-gold">{selectedApplicant.votes}</span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-gray">After Your Vote</span>
                    <span className="text-xl font-bold text-green-500">{selectedApplicant.votes + 1}</span>
                  </div>
                </div>

                {/* Warning */}
                <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 mb-6">
                  <p className="text-sm text-orange-400 flex items-start gap-2">
                    <FiAlertCircle className="mt-0.5 flex-shrink-0" />
                    Your vote is final and cannot be changed. You can only vote once per grant round.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button variant="outline" fullWidth onClick={closeModal}>
                    Cancel
                  </Button>
                  <Button 
                    variant="primary" 
                    fullWidth 
                    onClick={handleConfirmVote}
                    loading={isProcessing}
                  >
                    {isProcessing ? 'Submitting...' : 'Confirm Vote'}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default Grants;

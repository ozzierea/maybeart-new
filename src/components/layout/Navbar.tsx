import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { FiMenu, FiX, FiUser, FiLogOut, FiSettings, FiGrid, FiImage, FiChevronDown, FiCopy, FiExternalLink } from 'react-icons/fi';
import { IoWalletOutline } from 'react-icons/io5';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import { getImageUrl } from '@/lib/utils';
import { toast } from '@/components/ui/Toast';
import { shortenAddress, getExplorerUrl } from '@/lib/solana';
import { authService, userService } from '@/services/api';

interface UserProfile {
  walletAddress: string;
  displayName: string;
  role: 'artist' | 'collector' | 'user';
  isProfileComplete: boolean;
}

const Navbar: React.FC = () => {
  const router = useRouter();
  const { publicKey, connected, disconnect, connecting } = useWallet();
  const { setVisible: setWalletModalVisible } = useWalletModal();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Auth States
  const [isProfileSetupOpen, setIsProfileSetupOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // User profile state
  const [user, setUser] = useState<UserProfile | null>(null);

  // Profile setup form
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    role: '' as 'artist' | 'collector' | '',
    agreeToTerms: false
  });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // User avatar state
  const [userAvatar, setUserAvatar] = useState<string | null>(null);

  // Load avatar from localStorage on mount + route changes
  useEffect(() => {
    const savedUser = localStorage.getItem('maybeart_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setUserAvatar(parsed.avatar || null);
      } catch { /* ignore */ }
    }
  }, [connected, router.pathname]);

  // Helper to build avatar URL
  const getAvatarUrl = (avatar: string | null) => {
    if (!avatar) return null;
    return getImageUrl(avatar);
  };

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setShowUserMenu(false);
  }, [router.pathname]);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setShowUserMenu(false);
    if (showUserMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showUserMenu]);

  // B8/B9: Listen for profile updates (name, role, avatar) from other components
  useEffect(() => {
    const handleProfileUpdate = (e: CustomEvent<{ displayName: string; role: string; avatar?: string }>) => {
      if (user) {
        setUser({
          ...user,
          displayName: e.detail.displayName || user.displayName,
          role: (e.detail.role || user.role) as 'artist' | 'collector' | 'user',
        });
      }
      if (e.detail.avatar !== undefined) {
        setUserAvatar(e.detail.avatar || null);
      }
    };
    window.addEventListener('profileUpdated', handleProfileUpdate as EventListener);
    return () => window.removeEventListener('profileUpdated', handleProfileUpdate as EventListener);
  }, [user]);

  // A1/A4/A5: Track session auth to prevent welcome spam and redirect loops
  const redirectAfterAuth = (isFirstConnect: boolean) => {
    // Only redirect to dashboard on explicit first-time connect from homepage
    if (isFirstConnect && router.pathname === '/') {
      router.push('/dashboard');
    }
  };

  // Handle real wallet connection
  useEffect(() => {
    if (connected && publicKey) {
      const walletAddr = publicKey.toBase58();
      const alreadyAuthed = sessionStorage.getItem('maybeart_session_authed') || localStorage.getItem('maybeart_session_active');
      const isFirstConnect = !alreadyAuthed;

      (async () => {
        try {
          // Call backend to register/login the wallet
          const result = await authService.walletLogin(walletAddr);

          if (result && result.token) {
            // Save JWT token for authenticated requests
            localStorage.setItem('maybeart_token', result.token);

            const backendUser = result.user || result;

            if (backendUser.displayName) {
              // Existing user with a completed profile - save avatar too
              const completeUser: UserProfile = {
                walletAddress: walletAddr,
                displayName: backendUser.displayName,
                role: backendUser.role || 'user',
                isProfileComplete: true,
              };
              const savedAvatar = backendUser.avatar || null;
              localStorage.setItem('maybeart_user', JSON.stringify({ ...completeUser, avatar: savedAvatar }));
              setUser(completeUser);
              setUserAvatar(savedAvatar);
              // A4: Only show welcome on first connect in session
              if (isFirstConnect) {
                toast.success(`Welcome back, ${completeUser.displayName}!`);
                sessionStorage.setItem('maybeart_session_authed', '1'); localStorage.setItem('maybeart_session_active', '1');
              }
              redirectAfterAuth(isFirstConnect);
              return;
            }
          }

          // New user or backend unavailable - fall back to local check
          const savedUser = localStorage.getItem('maybeart_user');
          if (savedUser) {
            const parsed = JSON.parse(savedUser);
            if (parsed.walletAddress === walletAddr && parsed.isProfileComplete) {
              setUser(parsed);
              if (isFirstConnect) {
                sessionStorage.setItem('maybeart_session_authed', '1'); localStorage.setItem('maybeart_session_active', '1');
              }
              redirectAfterAuth(isFirstConnect);
              return;
            }
          }

          // First time user - show profile setup
          setUser({
            walletAddress: walletAddr,
            displayName: '',
            role: 'user',
            isProfileComplete: false,
          });
          setIsProfileSetupOpen(true);
          if (isFirstConnect) {
            toast.success(`Wallet connected: ${shortenAddress(walletAddr)}`);
            sessionStorage.setItem('maybeart_session_authed', '1'); localStorage.setItem('maybeart_session_active', '1');
          }
        } catch (err: any) {
          // Check if user is banned (403 with banned flag)
          const errMsg = err?.message || '';
          const isBanned = errMsg.includes('banned') || errMsg.includes('deactivated');
          if (isBanned) {
            toast.error(err.reason ? `Your account has been banned: ${err.reason}` : 'Your account has been banned. Please contact support.');
            try { await disconnect(); } catch {}
            localStorage.removeItem('maybeart_token');
            localStorage.removeItem('maybeart_user');
            localStorage.removeItem('maybeart_session_active');
            sessionStorage.removeItem('maybeart_session_authed');
            setUser(null);
            return;
          }

          console.warn('[Navbar] Wallet login API call failed, falling back to local:', err);

          // Fallback: check localStorage
          const savedUser = localStorage.getItem('maybeart_user');
          if (savedUser) {
            const parsed = JSON.parse(savedUser);
            if (parsed.walletAddress === walletAddr && parsed.isProfileComplete) {
              setUser(parsed);
              if (isFirstConnect) {
                sessionStorage.setItem('maybeart_session_authed', '1'); localStorage.setItem('maybeart_session_active', '1');
              }
              redirectAfterAuth(isFirstConnect);
              return;
            }
          }

          setUser({
            walletAddress: walletAddr,
            displayName: '',
            role: 'user',
            isProfileComplete: false,
          });
          setIsProfileSetupOpen(true);
          if (isFirstConnect) {
            toast.success(`Wallet connected: ${shortenAddress(walletAddr)}`);
            sessionStorage.setItem('maybeart_session_authed', '1'); localStorage.setItem('maybeart_session_active', '1');
          }
        }
      })();
    } else if (!connected) {
      setUser(null);
    }
  }, [connected, publicKey]);

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Gallery', href: '/gallery' },
    { name: 'Auctions', href: '/auctions' },
    { name: 'Staking', href: '/staking' },
    { name: 'Grants', href: '/grants' },
    { name: 'Buy Token', href: '/buy-tokens' },
  ];

  const isActive = (href: string) => router.pathname === href;

  // Open wallet modal (uses Solana wallet adapter modal)
  const handleConnectWallet = () => {
    setWalletModalVisible(true);
  };

  // Copy wallet address
  const handleCopyAddress = () => {
    if (publicKey) {
      navigator.clipboard.writeText(publicKey.toBase58());
      toast.success('Wallet address copied!');
    }
  };

  // Handle profile form change
  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setProfileForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (profileErrors[name]) {
      setProfileErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // B6: Removed role selection - role defaults to 'user'

  // Validate and save profile
  const handleSaveProfile = async () => {
    const errors: Record<string, string> = {};

    if (!profileForm.displayName.trim()) {
      errors.displayName = 'Display name is required';
    } else if (profileForm.displayName.length < 3) {
      errors.displayName = 'Minimum 3 characters';
    }

    if (!profileForm.agreeToTerms) {
      errors.agreeToTerms = 'You must agree to continue';
    }

    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors);
      return;
    }

    setIsSavingProfile(true);

    try {
      const token = localStorage.getItem('maybeart_token');

      if (token) {
        try {
          await userService.updateProfile(token, {
            displayName: profileForm.displayName,
            role: 'user',
          });
        } catch (apiErr) {
          console.warn('[Navbar] Profile update API failed, saving locally only:', apiErr);
        }
      }

      const completeUser: UserProfile = {
        walletAddress: user?.walletAddress || '',
        displayName: profileForm.displayName,
        role: 'user',
        isProfileComplete: true,
      };

      localStorage.setItem('maybeart_user', JSON.stringify(completeUser));
      setUser(completeUser);
      setIsSavingProfile(false);
      setIsProfileSetupOpen(false);

      toast.success(`Welcome to MaybeArt, ${profileForm.displayName}!`, 4000);
      sessionStorage.setItem('maybeart_session_authed', '1'); localStorage.setItem('maybeart_session_active', '1');

      // Only redirect to dashboard from homepage; stay on content pages
      redirectAfterAuth(true);
    } catch (err) {
      console.error('[Navbar] Failed to save profile:', err);
      toast.error('Failed to save profile. Please try again.');
      setIsSavingProfile(false);
    }
  };

  // A3: Handle disconnect = logout + wallet disconnect
  const handleDisconnect = async () => {
    try {
      await disconnect();
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('maybeart_token');
    localStorage.removeItem('maybeart_user');
    localStorage.removeItem('maybeart_session_active');
    sessionStorage.removeItem('maybeart_session_authed');
    setUser(null);
    setShowUserMenu(false);
    toast.success('Wallet disconnected');
    router.push('/');
  };

  return (
    <>
      <nav 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled ? 'bg-dark/95 backdrop-blur-md shadow-lg' : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2">
              <Image src="/logo.png" alt="MaybeArt" width={180} height={50} className="h-[50px] w-auto rounded-xl" />
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`relative font-medium transition-colors ${
                    isActive(link.href) 
                      ? 'text-primary' 
                      : 'text-white hover:text-primary'
                  }`}
                >
                  {link.name}
                  {isActive(link.href) && (
                    <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-primary rounded-full" />
                  )}
                </Link>
              ))}
            </div>

            {/* Desktop Right Section */}
            <div className="hidden md:flex items-center gap-4">
              {connected && user?.isProfileComplete ? (
                /* Connected State */
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowUserMenu(!showUserMenu);
                    }}
                    className="flex items-center gap-3 p-2 pr-4 bg-dark-100 hover:bg-dark-200 rounded-xl transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center overflow-hidden">
                      {userAvatar ? (
                        <img src={getAvatarUrl(userAvatar)!} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white font-semibold text-sm">
                          {user.displayName.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-white">{user.displayName}</p>
                      <p className="text-xs text-gray">{shortenAddress(user.walletAddress)}</p>
                    </div>
                    <FiChevronDown className={`text-gray transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {/* User Dropdown Menu */}
                  {showUserMenu && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-dark-100 border border-dark-200 rounded-xl shadow-xl overflow-hidden animate-fadeIn">
                      <div className="p-3 border-b border-dark-200">
                        <p className="text-xs text-gray">Connected as</p>
                        {/* B10: Show full wallet address with copy button */}
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-xs font-mono text-white break-all flex-1">{user.walletAddress}</p>
                          <button
                            onClick={handleCopyAddress}
                            className="text-gray hover:text-white transition-colors flex-shrink-0"
                            title="Copy address"
                          >
                            <FiCopy size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="py-2">
                        <Link href="/dashboard">
                          <div className="flex items-center gap-3 px-4 py-2 hover:bg-dark-200 cursor-pointer">
                            <FiGrid className="text-gray" />
                            <span className="text-white">Dashboard</span>
                          </div>
                        </Link>
                        <Link href="/dashboard/profile">
                          <div className="flex items-center gap-3 px-4 py-2 hover:bg-dark-200 cursor-pointer">
                            <FiUser className="text-gray" />
                            <span className="text-white">My Profile</span>
                          </div>
                        </Link>
                        <Link href="/dashboard/my-nfts">
                          <div className="flex items-center gap-3 px-4 py-2 hover:bg-dark-200 cursor-pointer">
                            <FiImage className="text-gray" />
                            <span className="text-white">My NFTs</span>
                          </div>
                        </Link>
                        <Link href="/dashboard/create">
                          <div className="flex items-center gap-3 px-4 py-2 hover:bg-dark-200 cursor-pointer">
                            <FiSettings className="text-gray" />
                            <span className="text-white">Create NFT</span>
                          </div>
                        </Link>
                      </div>

                      <div className="border-t border-dark-200 py-2">
                        <button
                          onClick={handleDisconnect}
                          className="flex items-center gap-3 px-4 py-2 hover:bg-dark-200 w-full text-left text-red-400"
                        >
                          <FiLogOut />
                          <span>Disconnect</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Connect Wallet Button */
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleConnectWallet}
                  loading={connecting}
                >
                  <IoWalletOutline size={18} />
                  {connecting ? 'Connecting...' : 'Connect Wallet'}
                </Button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 text-white hover:bg-dark-100 rounded-lg transition-colors"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-dark-100 border-t border-dark-200 animate-fadeIn">
            <div className="px-4 py-6 space-y-4">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`block py-3 px-4 rounded-lg font-medium transition-colors ${
                    isActive(link.href)
                      ? 'bg-primary/10 text-primary'
                      : 'text-white hover:bg-dark-200'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              
              <hr className="border-dark-200" />
              
              {connected && user?.isProfileComplete ? (
                <>
                  <div className="py-3 px-4 bg-dark rounded-lg">
                    <p className="text-sm text-gray">Connected as</p>
                    <p className="font-medium text-white">{user.displayName}</p>
                    <p className="text-xs font-mono text-gray break-all">{user.walletAddress}</p>
                    <button
                      onClick={handleCopyAddress}
                      className="text-xs text-primary hover:text-primary-light mt-1"
                    >
                      Copy Address
                    </button>
                  </div>
                  <Link href="/dashboard">
                    <div className="py-3 px-4 rounded-lg font-medium text-white hover:bg-dark-200 flex items-center gap-2">
                      <FiGrid /> Dashboard
                    </div>
                  </Link>
                  <button
                    onClick={handleDisconnect}
                    className="w-full py-3 px-4 rounded-lg font-medium text-red-400 hover:bg-dark-200 flex items-center gap-2"
                  >
                    <FiLogOut /> Disconnect
                  </button>
                </>
              ) : (
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleConnectWallet}
                  loading={connecting}
                >
                  <IoWalletOutline size={18} />
                  {connecting ? 'Connecting...' : 'Connect Wallet'}
                </Button>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Profile Setup Modal (First Time Users) */}
      <Modal
        isOpen={isProfileSetupOpen}
        onClose={() => {}} // Can't close without completing
        title="Complete Your Profile"
        size="md"
      >
        <div>
          <p className="text-gray text-center mb-6">
            Welcome! Let&apos;s set up your profile to get started.
          </p>

          {/* Connected Wallet Info */}
          <div className="bg-dark rounded-xl p-4 mb-6 flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
              <span className="text-green-500">✓</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray">Wallet Connected</p>
              <p className="text-sm font-medium text-white truncate">
                {user?.walletAddress ? shortenAddress(user.walletAddress) : ''}
              </p>
            </div>
          </div>

          {/* Display Name */}
          <div className="mb-4">
            <label className="block text-sm text-gray mb-2">Display Name *</label>
            <input
              type="text"
              name="displayName"
              value={profileForm.displayName}
              onChange={handleProfileChange}
              placeholder="How should we call you?"
              className={`input-dark ${profileErrors.displayName ? 'border-red-500' : ''}`}
            />
            {profileErrors.displayName && (
              <p className="text-red-500 text-xs mt-1">{profileErrors.displayName}</p>
            )}
          </div>

          {/* Terms */}
          <label className={`flex items-start gap-3 cursor-pointer mb-6 ${profileErrors.agreeToTerms ? 'text-red-500' : ''}`}>
            <input
              type="checkbox"
              name="agreeToTerms"
              checked={profileForm.agreeToTerms}
              onChange={handleProfileChange}
              className="mt-1 w-5 h-5 rounded border-dark-200 bg-dark text-primary focus:ring-primary"
            />
            <span className="text-sm text-gray">
              I agree to the{' '}
              <a href="/terms" className="text-primary hover:underline">Terms of Service</a> and{' '}
              <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>
            </span>
          </label>

          {/* Submit */}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleSaveProfile}
            loading={isSavingProfile}
          >
            {isSavingProfile ? 'Setting up...' : 'Complete Setup'}
          </Button>

          <p className="text-xs text-gray text-center mt-4">
            You can always change these settings later
          </p>
        </div>
      </Modal>
    </>
  );
};

export default Navbar;

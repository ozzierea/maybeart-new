import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { useWallet } from '@solana/wallet-adapter-react';
import {
  FiGrid, FiUser, FiImage, FiPlusSquare,
  FiDollarSign, FiMenu, FiX, FiHome,
  FiShoppingBag, FiTruck, FiCopy, FiSearch, FiMusic
} from 'react-icons/fi';
import { shortenAddress } from '@/lib/solana';
import { getImageUrl } from '@/lib/utils';
import { toast } from '@/components/ui/Toast';

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  onSearch?: (query: string) => void;
  showSearch?: boolean;
}

// Page info for dynamic heading in navbar
const PAGE_INFO: Record<string, { heading: string; description: string }> = {
  '/dashboard': { heading: 'Dashboard', description: "Here's what's happening with your art today." },
  '/dashboard/profile': { heading: 'My Profile', description: 'Manage your profile information and settings' },
  '/dashboard/my-nfts': { heading: 'My Artworks', description: 'Manage your artwork collection' },
  '/dashboard/create': { heading: 'Create NFT', description: 'Upload artwork, music, or physical art' },
  '/dashboard/bids': { heading: 'My Bids', description: 'Track and manage your auction bids' },
  '/dashboard/orders': { heading: 'My Orders', description: 'Track your physical artwork purchases' },
  '/dashboard/sales': { heading: 'My Sales', description: 'Manage your physical artwork sales' },
  '/dashboard/royalty-shares': { heading: 'Royalty Shares', description: 'Track your music NFT royalty shares and earnings' },
};

const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  title = 'Dashboard - MaybeArt',
  onSearch,
  showSearch = false,
}) => {
  const router = useRouter();
  const { publicKey } = useWallet();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // User data from localStorage + API
  const [user, setUser] = useState({
    displayName: '',
    walletAddress: '',
    role: 'user' as string,
    avatar: null as string | null,
  });

  // Helper to build avatar URL
  const getAvatarUrl = useCallback((avatar: string | null) => {
    if (!avatar) return null;
    return getImageUrl(avatar);
  }, []);

  // Load user from localStorage - runs on mount AND on route changes
  const loadUserFromStorage = useCallback(() => {
    const savedUser = localStorage.getItem('maybeart_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser({
          displayName: parsed.displayName || '',
          walletAddress: parsed.walletAddress || (publicKey ? publicKey.toBase58() : ''),
          role: parsed.role || 'user',
          avatar: parsed.avatar || null,
        });
      } catch {
        // ignore
      }
    } else if (publicKey) {
      setUser(prev => ({ ...prev, walletAddress: publicKey.toBase58() }));
    }
  }, [publicKey]);

  // Load on mount
  useEffect(() => {
    loadUserFromStorage();
  }, [loadUserFromStorage]);

  // Re-load avatar on route change to fix persistence issue
  useEffect(() => {
    loadUserFromStorage();
  }, [router.pathname, loadUserFromStorage]);

  // Listen for profile updates (name, avatar, etc.)
  useEffect(() => {
    const handleProfileUpdate = (e: CustomEvent<{ displayName: string; role: string; avatar?: string }>) => {
      setUser(prev => ({
        ...prev,
        displayName: e.detail.displayName || prev.displayName,
        role: e.detail.role || prev.role,
        avatar: e.detail.avatar !== undefined ? e.detail.avatar : prev.avatar,
      }));
    };
    window.addEventListener('profileUpdated', handleProfileUpdate as EventListener);
    return () => window.removeEventListener('profileUpdated', handleProfileUpdate as EventListener);
  }, []);

  const menuItems = [
    { name: 'Dashboard', href: '/dashboard', icon: FiGrid },
    { name: 'My Profile', href: '/dashboard/profile', icon: FiUser },
    { name: 'My NFTs', href: '/dashboard/my-nfts', icon: FiImage },
    { name: 'Create NFT', href: '/dashboard/create', icon: FiPlusSquare },
    { name: 'My Bids', href: '/dashboard/bids', icon: FiDollarSign },
    { name: 'My Orders', href: '/dashboard/orders', icon: FiShoppingBag },
    { name: 'My Sales', href: '/dashboard/sales', icon: FiTruck },
    { name: 'Royalty Shares', href: '/dashboard/royalty-shares', icon: FiMusic },
  ];

  const isActive = (href: string) => router.pathname === href;

  // Get current page info for dynamic heading
  const currentPage = PAGE_INFO[router.pathname] || { heading: 'Dashboard', description: '' };

  // Copy wallet address
  const copyWalletAddress = () => {
    if (user.walletAddress) {
      navigator.clipboard.writeText(user.walletAddress);
      toast.success('Wallet address copied!');
    }
  };

  // Handle search
  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onSearch?.(value);
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="min-h-screen bg-dark">
        {/* Top Navigation Bar */}
        <header className="fixed top-0 left-0 right-0 h-16 bg-dark-100 border-b border-dark-200 z-40">
          <div className="flex items-center justify-between h-full px-4">
            {/* Left Side - Mobile menu + Dynamic Page Heading */}
            <div className="flex items-center gap-4">
              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="lg:hidden p-2 text-gray hover:text-white hover:bg-dark-200 rounded-lg transition-colors"
              >
                {isSidebarOpen ? <FiX size={24} /> : <FiMenu size={24} />}
              </button>

              {/* Logo - mobile only */}
              <Link href="/" className="flex items-center gap-2 lg:hidden">
                <Image src="/logo.png" alt="MaybeArt" width={140} height={40} className="h-10 w-auto rounded-xl" />
              </Link>

              {/* Dynamic Page Heading - all screens */}
              <div>
                <h1 className="text-base lg:text-lg font-bold text-white leading-tight">{currentPage.heading}</h1>
                <p className="text-xs text-gray hidden sm:block">{currentPage.description}</p>
              </div>
            </div>

            {/* Center - Search Bar (only on pages that support it) */}
            {showSearch && (
              <div className="hidden md:flex items-center max-w-md w-full mx-4">
                <div className="relative w-full">
                  <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={17} />
                  <input
                    type="text"
                    placeholder={
                      router.pathname === '/dashboard/my-nfts' ? 'Search your NFTs by title...' :
                      router.pathname === '/dashboard/bids' ? 'Search bids by NFT title...' :
                      router.pathname === '/dashboard/orders' ? 'Search orders...' :
                      router.pathname === '/dashboard/sales' ? 'Search sales...' :
                      'Search...'
                    }
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="w-full bg-dark-200/60 border border-dark-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:bg-dark focus:ring-1 focus:ring-primary/30 transition-all"
                  />
                </div>
              </div>
            )}

            {/* Right Side */}
            <div className="flex items-center gap-3">
              {/* Back to Home */}
              <Link href="/">
                <button className="flex items-center gap-2 px-3 py-2 text-gray hover:text-white hover:bg-dark-200 rounded-lg transition-colors">
                  <FiHome size={18} />
                  <span className="hidden sm:inline text-sm">Back to Site</span>
                </button>
              </Link>

              {/* User Info */}
              <div className="flex items-center gap-3 p-2 bg-dark rounded-lg">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center overflow-hidden">
                  {user.avatar ? (
                    <img src={getAvatarUrl(user.avatar)!} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white font-semibold text-sm">
                      {user.displayName ? user.displayName.charAt(0).toUpperCase() : '?'}
                    </span>
                  )}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-white">{user.displayName || 'No Name Set'}</p>
                  <p className="text-xs text-gray">{user.walletAddress ? shortenAddress(user.walletAddress) : 'Not connected'}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Sidebar */}
        <aside className={`fixed top-16 left-0 bottom-0 w-64 bg-dark-100 border-r border-dark-200 z-30 transform transition-transform duration-300 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}>
          <div className="p-4">
            {/* User Card */}
            <div className="p-4 bg-dark rounded-xl mb-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center overflow-hidden">
                  {user.avatar ? (
                    <img src={getAvatarUrl(user.avatar)!} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white font-bold text-lg">
                      {user.displayName ? user.displayName.charAt(0).toUpperCase() : '?'}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white truncate">{user.displayName || 'No Name Set'}</p>
                </div>
              </div>
              {/* Full wallet address with copy */}
              <div className="flex items-center gap-2 bg-dark-100 rounded-lg p-2">
                <span className="text-xs text-gray font-mono break-all flex-1">
                  {user.walletAddress || 'No wallet connected'}
                </span>
                {user.walletAddress && (
                  <button onClick={copyWalletAddress} className="text-gray hover:text-white transition-colors flex-shrink-0" title="Copy">
                    <FiCopy size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Navigation */}
            <nav className="space-y-1">
              {menuItems.map((item) => (
                <Link key={item.name} href={item.href}>
                  <div
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      isActive(item.href)
                        ? 'bg-primary text-white'
                        : 'text-gray hover:text-white hover:bg-dark-200'
                    }`}
                    onClick={() => setIsSidebarOpen(false)}
                  >
                    <item.icon size={20} />
                    <span className="font-medium">{item.name}</span>
                  </div>
                </Link>
              ))}
            </nav>
          </div>
        </aside>

        {/* Mobile Overlay */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-dark/80 z-20 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="lg:ml-64 pt-16 min-h-screen">
          <div className="p-4 sm:p-6">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </div>
        </main>
      </div>
    </>
  );
};

export default DashboardLayout;

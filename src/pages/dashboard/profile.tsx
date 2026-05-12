import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import { userService } from '@/services/api';
import { getImageUrl } from '@/lib/utils';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiUser, FiMail, FiCamera, FiCheck, FiCopy, FiExternalLink, FiAlertTriangle } from 'react-icons/fi';
import { FaTwitter, FaInstagram, FaDiscord } from 'react-icons/fa';

const Profile: React.FC = () => {
  const { publicKey, disconnect } = useWallet();
  const walletAddress = publicKey ? publicKey.toBase58() : '';
  const router = useRouter();

  // Profile state
  const [profile, setProfile] = useState({
    displayName: '',
    email: '',
    bio: '',
    twitter: '',
    instagram: '',
    discord: '',
    role: 'artist' as const
  });

  // D14: Only 3 stat counters + D17/D18: wallet balances
  const [stats, setStats] = useState({
    nftsCreated: 0,
    nftsSold: 0,
    totalEarnings: 0,
  });
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [tokenBalance, setTokenBalance] = useState<number | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState(profile);
  const [isSaving, setIsSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete account state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('maybeart_token');
    if (!token) return;

    const fetchProfile = async () => {
      const data = await userService.getProfile(token);
      if (data) {
        setProfile({
          displayName: data.displayName || '',
          email: data.email || '',
          bio: data.bio || '',
          twitter: data.socialLinks?.twitter || '',
          instagram: data.socialLinks?.instagram || '',
          discord: data.socialLinks?.discord || '',
          role: data.role || 'artist',
        });
        setEditedProfile({
          displayName: data.displayName || '',
          email: data.email || '',
          bio: data.bio || '',
          twitter: data.socialLinks?.twitter || '',
          instagram: data.socialLinks?.instagram || '',
          discord: data.socialLinks?.discord || '',
          role: data.role || 'artist',
        });
        if (data.stats) {
          setStats({
            nftsCreated: data.stats.nftsCreated || 0,
            nftsSold: data.stats.nftsSold || 0,
            totalEarnings: data.stats.totalEarnings || 0,
          });
        }
        // Load avatar from backend
        if (data.avatar) {
          setAvatarUrl(getImageUrl(data.avatar));
        }
      }
    };

    fetchProfile();
  }, []);

  // D17/D18: Fetch wallet SOL balance and token balance
  const { connection } = useConnection();
  useEffect(() => {
    if (!publicKey || !connection) return;
    connection.getBalance(publicKey).then(bal => {
      setWalletBalance(bal / LAMPORTS_PER_SOL);
    }).catch(() => {});
    // Fetch MaybeArt token balance
    const tokenMint = process.env.NEXT_PUBLIC_TOKEN_MINT_ADDRESS;
    if (tokenMint) {
      import('@solana/web3.js').then(({ PublicKey: PK }) => {
        import('@solana/spl-token').then(({ getAssociatedTokenAddress, getAccount }) => {
          const mintPk = new PK(tokenMint);
          getAssociatedTokenAddress(mintPk, publicKey).then(ata => {
            getAccount(connection, ata).then(acc => {
              setTokenBalance(Number(acc.amount) / 1e9);
            }).catch(() => setTokenBalance(0));
          }).catch(() => setTokenBalance(0));
        }).catch(() => {});
      }).catch(() => {});
    }
  }, [publicKey, connection]);

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditedProfile(prev => ({ ...prev, [name]: value }));
  };

  // Handle avatar upload
  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type and size
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    // Show preview immediately
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarUrl(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload to backend
    const token = localStorage.getItem('maybeart_token');
    if (!token) {
      toast.error('Please connect your wallet first');
      return;
    }

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL!;
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await fetch(`${apiBase}/users/avatar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.ok) {
        const json = await res.json();
        // Update with actual server URL
        if (json.data?.avatar) {
          setAvatarUrl(getImageUrl(json.data.avatar));
          // B8: Instantly update navbar and sidebar avatar
          const savedUser = localStorage.getItem('maybeart_user');
          if (savedUser) {
            try {
              const parsed = JSON.parse(savedUser);
              parsed.avatar = json.data.avatar;
              localStorage.setItem('maybeart_user', JSON.stringify(parsed));
              window.dispatchEvent(new CustomEvent('profileUpdated', {
                detail: { displayName: parsed.displayName, role: parsed.role, avatar: json.data.avatar }
              }));
            } catch { /* ignore */ }
          }
        }
        toast.success('Avatar uploaded successfully!');
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.message || 'Failed to upload avatar');
      }
    } catch (err) {
      console.error('Avatar upload failed:', err);
      toast.error('Failed to upload avatar. Please try again.');
    }
  };

  // Handle save
  const handleSave = async () => {
    setIsSaving(true);
    try {
      const token = localStorage.getItem('maybeart_token');
      if (!token) {
        toast.error('Not authenticated. Please connect your wallet first.');
        setIsSaving(false);
        return;
      }

      const result = await userService.updateProfile(token, editedProfile as unknown as Record<string, unknown>);
      if (result) {
        // Update local state with server response
        setProfile({
          displayName: result.displayName || editedProfile.displayName,
          email: result.email || editedProfile.email,
          bio: result.bio || editedProfile.bio,
          twitter: result.socialLinks?.twitter || editedProfile.twitter,
          instagram: result.socialLinks?.instagram || editedProfile.instagram,
          discord: result.socialLinks?.discord || editedProfile.discord,
          role: result.role || editedProfile.role,
        });

        // Also update localStorage so DashboardLayout picks up the new name
        const savedUser = localStorage.getItem('maybeart_user');
        if (savedUser) {
          try {
            const parsed = JSON.parse(savedUser);
            parsed.displayName = result.displayName || editedProfile.displayName;
            parsed.role = result.role || editedProfile.role;
            localStorage.setItem('maybeart_user', JSON.stringify(parsed));
            // Dispatch custom event to notify Navbar and other components
            window.dispatchEvent(new CustomEvent('profileUpdated', {
              detail: { displayName: parsed.displayName, role: parsed.role }
            }));
          } catch { /* ignore */ }
        }

        setIsEditing(false);
        toast.success('Profile updated successfully!');
      } else {
        toast.error('Failed to update profile. Please try again.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      console.error('Profile save failed:', msg);
      toast.error(`Failed to save profile: ${msg}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle cancel
  const handleCancel = () => {
    setEditedProfile(profile);
    setIsEditing(false);
  };

  // Copy wallet address
  const copyWalletAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    toast.success('Wallet address copied!');
  };

  // Handle delete account
  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      toast.error('Please type DELETE to confirm');
      return;
    }

    setIsDeleting(true);
    try {
      const token = localStorage.getItem('maybeart_token');
      if (!token) {
        toast.error('Not authenticated');
        return;
      }

      const apiBase = process.env.NEXT_PUBLIC_API_URL!;
      const res = await fetch(`${apiBase}/users/account`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        // Clear local storage
        localStorage.removeItem('maybeart_token');
        localStorage.removeItem('maybeart_user');
        // Disconnect wallet
        await disconnect();
        toast.success('Account deleted successfully');
        // Redirect to home
        router.push('/');
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.message || 'Failed to delete account');
      }
    } catch (err) {
      console.error('Delete account failed:', err);
      toast.error('Failed to delete account. Please try again.');
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
      setDeleteConfirmText('');
    }
  };

  return (
    <DashboardLayout title="My Profile - MaybeArt">
      <div className="grid lg:grid-cols-3 gap-6 mt-2">
        {/* Left Column - Profile Card */}
        <div className="lg:col-span-1">
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6 text-center">
            {/* Avatar */}
            <div className="relative w-32 h-32 mx-auto mb-4">
              <div className="w-full h-full rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center overflow-hidden">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl font-bold text-white">
                    {profile.displayName ? profile.displayName.charAt(0).toUpperCase() : '?'}
                  </span>
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarChange}
                accept="image/*"
                className="hidden"
              />
              <button
                onClick={handleAvatarClick}
                className="absolute bottom-0 right-0 w-10 h-10 bg-dark-200 hover:bg-dark-300 rounded-full flex items-center justify-center border-4 border-dark-100 transition-colors"
              >
                <FiCamera className="text-gray" />
              </button>
            </div>

            <h2 className="text-xl font-bold text-white mb-4">{profile.displayName || 'No Name Set'}</h2>

            {/* B10: Wallet Address - full width with copy */}
            <div className="bg-dark rounded-xl p-3 mb-4">
              <p className="text-xs text-gray mb-1">Wallet Address</p>
              <div className="flex items-center gap-2">
                {walletAddress ? (
                  <>
                    <span className="text-xs font-mono text-white break-all flex-1">
                      {walletAddress}
                    </span>
                    <button
                      onClick={copyWalletAddress}
                      className="text-gray hover:text-white transition-colors flex-shrink-0"
                    >
                      <FiCopy size={14} />
                    </button>
                  </>
                ) : (
                  <span className="text-sm text-gray">No wallet connected</span>
                )}
              </div>
            </div>

            {/* View Public Profile */}
            {walletAddress ? (
              <Link href={`/artist/${walletAddress}`}>
                <Button variant="outline" fullWidth>
                  <FiExternalLink />
                  View Public Profile
                </Button>
              </Link>
            ) : (
              <Button variant="outline" fullWidth disabled>
                <FiExternalLink />
                View Public Profile
              </Button>
            )}
          </div>

          {/* D14: Stats - only 3 counters + D17/D18: wallet balances */}
          <div className="bg-dark-100 rounded-xl border border-dark-200 p-6 mt-6">
            <h3 className="font-semibold text-white mb-4">Stats</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray">NFTs Created</span>
                <span className="text-white font-semibold">{stats.nftsCreated}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">NFTs Sold</span>
                <span className="text-white font-semibold">{stats.nftsSold}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">Total Earnings</span>
                <span className="text-secondary font-semibold">{parseFloat(stats.totalEarnings.toFixed(2))} SOL</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">My Wallet Money</span>
                <span className="text-accent-gold font-semibold">{walletBalance !== null ? `${walletBalance.toFixed(4)} SOL` : '--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray">MaybeArt Token</span>
                <span className="text-primary font-semibold">{tokenBalance !== null ? `${tokenBalance.toLocaleString()} $MAYBEART` : '--'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Edit Form */}
        <div className="lg:col-span-2">
          <div className="bg-dark-100 rounded-xl border border-dark-200">
            <div className="flex items-center justify-between p-6 border-b border-dark-200">
              <h2 className="text-lg font-semibold text-white">Profile Information</h2>
              {!isEditing ? (
                <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                  Edit Profile
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={handleCancel}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleSave} loading={isSaving}>
                    <FiCheck /> Save
                  </Button>
                </div>
              )}
            </div>

            <div className="p-6 space-y-6">
              {/* Display Name */}
              <div>
                <label className="block text-sm text-gray mb-2">Display Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="displayName"
                    value={editedProfile.displayName}
                    onChange={handleChange}
                    className="input-dark"
                  />
                ) : (
                  <p className="text-white bg-dark rounded-lg p-3">{profile.displayName || 'Not set'}</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm text-gray mb-2">Email (Private)</label>
                {isEditing ? (
                  <input
                    type="email"
                    name="email"
                    value={editedProfile.email}
                    onChange={handleChange}
                    className="input-dark"
                  />
                ) : (
                  <p className="text-white bg-dark rounded-lg p-3">{profile.email || 'Not set'}</p>
                )}
              </div>

              {/* Bio */}
              <div>
                <label className="block text-sm text-gray mb-2">Bio</label>
                {isEditing ? (
                  <textarea
                    name="bio"
                    value={editedProfile.bio}
                    onChange={handleChange}
                    rows={4}
                    className="input-dark resize-none"
                    placeholder="Tell the world about yourself..."
                  />
                ) : (
                  <p className="text-white bg-dark rounded-lg p-3">
                    {profile.bio || 'No bio added yet'}
                  </p>
                )}
              </div>

              {/* Social Links */}
              <div>
                <label className="block text-sm text-gray mb-4">Social Links</label>
                <div className="space-y-3">
                  {/* Twitter */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#1DA1F2]/20 rounded-lg flex items-center justify-center">
                      <FaTwitter className="text-[#1DA1F2]" />
                    </div>
                    {isEditing ? (
                      <input
                        type="text"
                        name="twitter"
                        value={editedProfile.twitter}
                        onChange={handleChange}
                        placeholder="@username"
                        className="input-dark flex-1"
                      />
                    ) : (
                      <p className="text-white">{profile.twitter || 'Not connected'}</p>
                    )}
                  </div>

                  {/* Instagram */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#E4405F]/20 rounded-lg flex items-center justify-center">
                      <FaInstagram className="text-[#E4405F]" />
                    </div>
                    {isEditing ? (
                      <input
                        type="text"
                        name="instagram"
                        value={editedProfile.instagram}
                        onChange={handleChange}
                        placeholder="@username"
                        className="input-dark flex-1"
                      />
                    ) : (
                      <p className="text-white">{profile.instagram || 'Not connected'}</p>
                    )}
                  </div>

                  {/* Discord */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#5865F2]/20 rounded-lg flex items-center justify-center">
                      <FaDiscord className="text-[#5865F2]" />
                    </div>
                    {isEditing ? (
                      <input
                        type="text"
                        name="discord"
                        value={editedProfile.discord}
                        onChange={handleChange}
                        placeholder="username#0000"
                        className="input-dark flex-1"
                      />
                    ) : (
                      <p className="text-white">{profile.discord || 'Not connected'}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-dark-100 rounded-xl border border-red-500/30 mt-6">
            <div className="p-6 border-b border-dark-200">
              <h2 className="text-lg font-semibold text-red-400">Danger Zone</h2>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-white">Delete Account</p>
                  <p className="text-sm text-gray">
                    Permanently delete your account and all associated data
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                  onClick={() => setShowDeleteModal(true)}
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteConfirmText('');
        }}
        title="Delete Account"
        size="md"
      >
        <div className="text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FiAlertTriangle className="text-red-500 text-3xl" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Are you sure?</h3>
          <p className="text-gray mb-6">
            This action cannot be undone. All your data, NFTs, and account information will be permanently deleted.
          </p>

          <div className="mb-6">
            <label className="block text-sm text-gray mb-2">
              Type <span className="text-red-500 font-bold">DELETE</span> to confirm
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="input-dark text-center"
            />
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              fullWidth
              onClick={() => {
                setShowDeleteModal(false);
                setDeleteConfirmText('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              fullWidth
              className="bg-red-500 hover:bg-red-600"
              onClick={handleDeleteAccount}
              loading={isDeleting}
              disabled={deleteConfirmText !== 'DELETE'}
            >
              Delete Account
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default Profile;

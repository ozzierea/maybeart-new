import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { FaFacebookF, FaXTwitter } from 'react-icons/fa6';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    marketplace: [
      { name: 'Explore', href: '/gallery' },
      { name: 'Auctions', href: '/auctions' },
      { name: 'Create', href: '/dashboard/create' },
      { name: 'Buy Tokens', href: '/buy-tokens' },
    ],
    resources: [
      { name: 'Whitepaper', href: '/whitepaper' },
      { name: 'Support', href: '/support' },
    ],
    community: [
      { name: 'Staking', href: '/staking' },
      { name: 'Grants', href: '/grants' },
      { name: 'Voting', href: '/grants' },
      { name: 'Token', href: '/buy-tokens' },
    ],
    legal: [
      { name: 'Terms of Service', href: '/terms' },
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Cookie Policy', href: '/cookies' },
    ],
  };

  const socialLinks = [
    { icon: FaFacebookF, href: 'https://www.facebook.com/profile.php?id=61582340049006', name: 'Facebook' },
    { icon: FaXTwitter, href: 'https://x.com/maybeartcrypto', name: 'X' },
  ];

  return (
    <footer className="bg-dark-100 border-t border-dark-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Footer */}
        <div className="py-12 grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <Image src="/logo.png" alt="MaybeArt" width={180} height={50} className="h-[50px] w-auto rounded-xl" />
            </Link>
            <p className="text-gray text-sm mb-4">
              Where Art Meets Blockchain. The premier NFT marketplace for digital and physical art on Solana.
            </p>
            {/* Social Links */}
            <div className="flex gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 bg-dark-200 hover:bg-primary rounded-lg flex items-center justify-center text-gray hover:text-white transition-all"
                  aria-label={social.name}
                >
                  <social.icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {/* Marketplace Links */}
          <nav aria-label="Marketplace links">
            <h2 className="font-semibold text-white mb-4 text-base">Marketplace</h2>
            <ul className="space-y-2">
              {footerLinks.marketplace.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray hover:text-primary transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Resources Links */}
          <nav aria-label="Resources links">
            <h2 className="font-semibold text-white mb-4 text-base">Resources</h2>
            <ul className="space-y-2">
              {footerLinks.resources.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray hover:text-primary transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Community Links */}
          <nav aria-label="Community links">
            <h2 className="font-semibold text-white mb-4 text-base">Community</h2>
            <ul className="space-y-2">
              {footerLinks.community.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray hover:text-primary transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Legal Links */}
          <nav aria-label="Legal links">
            <h2 className="font-semibold text-white mb-4 text-base">Legal</h2>
            <ul className="space-y-2">
              {footerLinks.legal.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-gray hover:text-primary transition-colors text-sm"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom Bar */}
        <div className="py-6 border-t border-dark-200 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray text-sm">
            © {currentYear} MaybeArt. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            <span className="text-gray text-sm">Built on</span>
            <span className="text-secondary font-semibold">Solana</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

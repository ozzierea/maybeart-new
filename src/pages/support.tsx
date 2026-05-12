import React, { useState } from 'react';
import Layout from '@/components/layout/Layout';

interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

const faqData: FAQItem[] = [
  {
    category: 'Getting Started',
    question: 'What is MaybeArt?',
    answer: 'MaybeArt is a next-generation NFT and physical art marketplace built on the Solana blockchain. We enable artists to mint, list, and sell both digital NFTs and tokenized physical artwork, while collectors can discover and purchase unique pieces with low transaction fees.',
  },
  {
    category: 'Getting Started',
    question: 'How do I create an account?',
    answer: 'To get started with MaybeArt, you need a Solana-compatible wallet such as Phantom or Solflare. Simply connect your wallet using the "Connect Wallet" button in the top navigation bar, and your account will be automatically created. You can then set up your profile with a display name, avatar, and bio.',
  },
  {
    category: 'Getting Started',
    question: 'Which wallets are supported?',
    answer: 'MaybeArt supports all major Solana wallets including Phantom, Solflare, Backpack, and any wallet compatible with the Solana Wallet Adapter standard. We recommend Phantom for the best experience.',
  },
  {
    category: 'Buying & Selling',
    question: 'How do I buy an NFT on MaybeArt?',
    answer: 'Browse the Gallery or Auctions page to find artwork you love. For fixed-price listings, click "Buy Now" and confirm the transaction in your wallet. For auctions, place a bid and wait for the auction to end. If you are the highest bidder, the NFT will be transferred to your wallet automatically.',
  },
  {
    category: 'Buying & Selling',
    question: 'How do I list my artwork for sale?',
    answer: 'First, connect your wallet and set up your artist profile. Navigate to "Create" to mint a new NFT by uploading your artwork, adding metadata (title, description, category), and setting your price. You can choose between a fixed-price listing or an auction format. Your artwork will appear in the Gallery once the transaction is confirmed on-chain.',
  },
  {
    category: 'Buying & Selling',
    question: 'What fees does MaybeArt charge?',
    answer: 'MaybeArt charges a 2.5% marketplace fee on each sale. Additionally, 10% of every sale goes to the community Artist Grant Fund. Solana network transaction fees are minimal (typically less than $0.01). Artists can also set custom royalty percentages (up to 10%) for secondary sales.',
  },
  {
    category: 'Buying & Selling',
    question: 'How do auctions work?',
    answer: 'Artists can list their work as timed auctions with a starting price and optional reserve price. Collectors place bids during the auction period. When the auction ends, the highest bidder wins the NFT. If the reserve price is not met, the auction can be extended or the item returned to the seller.',
  },
  {
    category: '$MAYBEART Token',
    question: 'What is the $MAYBEART token?',
    answer: 'The $MAYBEART token is the native utility token of the MaybeArt ecosystem. It is an SPL token on the Solana blockchain used for staking, governance voting, reduced marketplace fees, and participating in the Artist Grant Program.',
  },
  {
    category: '$MAYBEART Token',
    question: 'How do I buy $MAYBEART tokens?',
    answer: 'You can purchase $MAYBEART tokens directly on our platform through the "Buy Tokens" page, or through supported decentralized exchanges on Solana. The token can be swapped for SOL or USDC on major Solana DEXs.',
  },
  {
    category: '$MAYBEART Token',
    question: 'What are the benefits of staking $MAYBEART?',
    answer: 'Staking $MAYBEART tokens earns you passive rewards (APY varies by lock period: 5% flexible, 12% for 30-day lock, 20% for 90-day lock). Stakers also gain voting power in the Artist Grant Program and governance proposals. Staking 100+ tokens gives you one vote per grant round.',
  },
  {
    category: 'Artist Grants',
    question: 'How does the Artist Grant Program work?',
    answer: '10% of every marketplace sale is directed to the Grant Fund. When the fund reaches its target, a new grant round opens. Artists submit proposals, and community members who have staked 100+ $MAYBEART tokens can vote for their favorite applicant. The artist with the most votes receives the grant.',
  },
  {
    category: 'Artist Grants',
    question: 'How do I apply for a grant?',
    answer: 'To apply for a grant, you need a verified artist profile on MaybeArt. When a new grant round opens, navigate to the Grants page and submit your application with a project title, description, and the amount you are requesting. Applications are reviewed and then opened for community voting.',
  },
  {
    category: 'Technical Support',
    question: 'My transaction failed. What should I do?',
    answer: 'Transaction failures are usually caused by insufficient SOL balance for gas fees, network congestion, or wallet connection issues. Ensure you have at least 0.01 SOL in your wallet for transaction fees. Try disconnecting and reconnecting your wallet, then attempt the transaction again. If the issue persists, contact our support team.',
  },
  {
    category: 'Technical Support',
    question: 'I purchased an NFT but it is not showing in my collection.',
    answer: 'After purchasing an NFT, it may take a few moments for the transaction to be confirmed on the Solana blockchain. Refresh the page after 30 seconds. If the NFT still does not appear, check the transaction status on Solana Explorer using the transaction ID from your wallet. Contact support if the issue persists for more than 5 minutes.',
  },
  {
    category: 'Technical Support',
    question: 'How do I report an issue or bug?',
    answer: 'You can report issues by emailing our support team at info@maybeart.io or by joining our Discord community and posting in the #support channel. Please include as much detail as possible, including your wallet address, the transaction ID (if applicable), screenshots, and a description of the issue.',
  },
];

const categories = Array.from(new Set(faqData.map((item) => item.category)));

const Support: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const filteredFAQ = activeCategory === 'All'
    ? faqData
    : faqData.filter((item) => item.category === activeCategory);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <Layout
      title="Support & FAQ - MaybeArt Help Center"
      description="Get help with MaybeArt. Browse our FAQ for answers about buying, selling, staking, and using the platform. Contact our support team for additional assistance."
      keywords={['MaybeArt support', 'FAQ', 'help center', 'NFT marketplace help', 'contact support']}
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Help & <span className="text-primary">Support</span>
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              Find answers to common questions or get in touch with our support team.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2 mb-10 justify-center">
            <button
              onClick={() => { setActiveCategory('All'); setOpenIndex(null); }}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                activeCategory === 'All'
                  ? 'bg-primary text-white'
                  : 'bg-dark-100 text-gray hover:text-white hover:bg-dark-200'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => { setActiveCategory(cat); setOpenIndex(null); }}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                  activeCategory === cat
                    ? 'bg-primary text-white'
                    : 'bg-dark-100 text-gray hover:text-white hover:bg-dark-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* FAQ Items */}
          <div className="space-y-3 mb-16">
            {filteredFAQ.map((item, index) => (
              <div
                key={index}
                className="bg-dark-100 rounded-xl border border-dark-200 overflow-hidden"
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-dark-200/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 pr-4">
                    <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-md whitespace-nowrap">
                      {item.category}
                    </span>
                    <h3 className="font-semibold text-white">{item.question}</h3>
                  </div>
                  <svg
                    className={`w-5 h-5 text-gray flex-shrink-0 transition-transform duration-200 ${
                      openIndex === index ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {openIndex === index && (
                  <div className="px-5 pb-5 pt-0">
                    <div className="pl-0 md:pl-[calc(0.75rem+var(--tag-width,0px))]">
                      <p className="text-gray-light leading-relaxed">{item.answer}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Contact Section */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-white text-center mb-8">
              Still Need <span className="text-primary">Help?</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Email Support */}
              <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 text-center">
                <div className="w-14 h-14 mx-auto mb-4 bg-primary/10 rounded-xl flex items-center justify-center">
                  <svg className="w-7 h-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                </div>
                <h3 className="font-semibold text-white mb-2">Email Support</h3>
                <p className="text-sm text-gray mb-3">Send us an email and we will get back to you within 24 hours.</p>
                <a href="mailto:info@maybeart.io" className="text-primary hover:text-primary-light font-medium transition-colors">
                  info@maybeart.io
                </a>
              </div>

              {/* Discord */}
              <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 text-center">
                <div className="w-14 h-14 mx-auto mb-4 bg-secondary/10 rounded-xl flex items-center justify-center">
                  <svg className="w-7 h-7 text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
                  </svg>
                </div>
                <h3 className="font-semibold text-white mb-2">Discord Community</h3>
                <p className="text-sm text-gray mb-3">Join our Discord for real-time help from the community and team.</p>
                <span className="text-secondary font-medium">
                  discord.gg/maybeart
                </span>
              </div>

              {/* Twitter / X */}
              <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 text-center">
                <div className="w-14 h-14 mx-auto mb-4 bg-accent-gold/10 rounded-xl flex items-center justify-center">
                  <svg className="w-7 h-7 text-accent-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-white mb-2">Social Media</h3>
                <p className="text-sm text-gray mb-3">Follow us on X (Twitter) for announcements and updates.</p>
                <span className="text-accent-gold font-medium">
                  @MaybeArtNFT
                </span>
              </div>
            </div>
          </div>

          {/* Response Time Notice */}
          <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 text-center">
            <h3 className="font-semibold text-white mb-2">Support Hours</h3>
            <p className="text-gray text-sm">
              Our support team is available Monday through Friday, 9:00 AM to 6:00 PM UTC.
              We aim to respond to all inquiries within 24 hours during business days.
              For urgent issues, please use our Discord community for faster assistance.
            </p>
          </div>

        </div>
      </section>
    </Layout>
  );
};

export default Support;

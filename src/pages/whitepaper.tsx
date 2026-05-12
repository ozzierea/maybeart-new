import React from 'react';
import Layout from '@/components/layout/Layout';

const Whitepaper: React.FC = () => {
  return (
    <Layout
      title="Whitepaper - MaybeArt Platform"
      description="Read the MaybeArt whitepaper to learn about our vision, tokenomics, roadmap, and how we are revolutionizing the NFT and physical art marketplace on Solana."
      keywords={['MaybeArt whitepaper', 'tokenomics', 'roadmap', 'NFT marketplace', 'Solana', 'MAYBEART token']}
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              MaybeArt <span className="text-primary">Whitepaper</span>
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              A comprehensive overview of our platform vision, tokenomics, technology, and roadmap for the future of digital and physical art.
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 bg-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Table of Contents */}
          <div className="bg-dark-100 rounded-2xl p-8 border border-dark-200 mb-12">
            <h2 className="text-xl font-bold text-white mb-6">Table of Contents</h2>
            <nav className="space-y-3">
              {[
                { num: '1', title: 'Executive Summary' },
                { num: '2', title: 'Problem Statement' },
                { num: '3', title: 'The MaybeArt Solution' },
                { num: '4', title: 'Platform Architecture' },
                { num: '5', title: 'Tokenomics ($MAYBEART)' },
                { num: '6', title: 'Staking & Governance' },
                { num: '7', title: 'Artist Grant Program' },
                { num: '8', title: 'Roadmap' },
                { num: '9', title: 'Team & Advisors' },
              ].map((item) => (
                <a
                  key={item.num}
                  href={`#section-${item.num}`}
                  className="flex items-center gap-3 text-gray hover:text-primary transition-colors"
                >
                  <span className="w-8 h-8 rounded-lg bg-dark-200 flex items-center justify-center text-sm font-semibold text-white">
                    {item.num}
                  </span>
                  <span>{item.title}</span>
                </a>
              ))}
            </nav>
          </div>

          {/* Section 1 */}
          <div id="section-1" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">1. Executive Summary</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-light leading-relaxed mb-4">
                MaybeArt is a next-generation marketplace built on the Solana blockchain that bridges the gap between digital NFTs and physical artwork. Our platform empowers artists to tokenize, showcase, and sell their creations while providing collectors with a trusted, transparent, and low-cost marketplace.
              </p>
              <p className="text-gray-light leading-relaxed mb-4">
                By leveraging Solana&apos;s high throughput and low transaction fees, MaybeArt offers a seamless experience for minting, listing, auctioning, and purchasing art. Our native $MAYBEART token powers the ecosystem through staking, governance, and community-funded artist grants.
              </p>
              <p className="text-gray-light leading-relaxed">
                Our mission is to democratize the art world by removing barriers to entry for emerging artists and providing collectors with access to unique, authenticated artwork from around the globe.
              </p>
            </div>
          </div>

          {/* Section 2 */}
          <div id="section-2" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">2. Problem Statement</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-light leading-relaxed mb-4">
                The traditional art market suffers from a number of systemic challenges that limit accessibility, transparency, and fairness for both artists and collectors:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {[
                  { title: 'High Barriers to Entry', desc: 'Emerging artists struggle to gain visibility without gallery representation or industry connections.' },
                  { title: 'Opaque Pricing', desc: 'Traditional art markets lack transparent pricing mechanisms, leading to information asymmetry.' },
                  { title: 'High Fees', desc: 'Gallery commissions and auction house fees can consume 30-50% of the final sale price.' },
                  { title: 'Lack of Provenance', desc: 'Verifying the authenticity and ownership history of artwork remains a significant challenge.' },
                  { title: 'Limited Reach', desc: 'Physical art is restricted by geography, making it difficult for artists to access global markets.' },
                  { title: 'No Ongoing Royalties', desc: 'Artists rarely benefit from secondary sales of their work in traditional markets.' },
                ].map((item) => (
                  <div key={item.title} className="bg-dark-100 rounded-xl p-5 border border-dark-200">
                    <h4 className="font-semibold text-white mb-2">{item.title}</h4>
                    <p className="text-sm text-gray">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div id="section-3" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">3. The MaybeArt Solution</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-light leading-relaxed mb-6">
                MaybeArt addresses these challenges through a comprehensive platform that combines blockchain technology with a user-friendly marketplace experience:
              </p>
              <div className="space-y-4 mb-6">
                {[
                  { title: 'Dual Marketplace', desc: 'Support for both digital NFTs and tokenized physical artwork, allowing artists to reach collectors in both spaces.' },
                  { title: 'Low Transaction Fees', desc: 'Built on Solana, transactions cost a fraction of a cent, ensuring artists retain more of their earnings.' },
                  { title: 'Automated Royalties', desc: 'Smart contracts enforce creator royalties on every secondary sale, ensuring artists benefit from appreciation in their work.' },
                  { title: 'On-Chain Provenance', desc: 'Every artwork has a verifiable ownership history recorded on the blockchain, eliminating concerns about authenticity.' },
                  { title: 'Community Governance', desc: 'Token holders participate in platform decisions and artist grant allocation through decentralized voting.' },
                  { title: 'Artist Grants', desc: '10% of every sale is allocated to a community-governed grant fund that supports emerging artists.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-white mb-1">{item.title}</h4>
                      <p className="text-gray-light text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 4 */}
          <div id="section-4" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">4. Platform Architecture</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-light leading-relaxed mb-6">
                MaybeArt is built on a modern, scalable technology stack designed for performance, security, and an excellent user experience.
              </p>
              <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 mb-6">
                <h4 className="font-semibold text-white mb-4">Technology Stack</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { label: 'Blockchain', value: 'Solana (SPL Tokens, Metaplex NFT Standard)' },
                    { label: 'Smart Contracts', value: 'Rust / Anchor Framework' },
                    { label: 'Frontend', value: 'Next.js / React / TypeScript' },
                    { label: 'Backend', value: 'Node.js / Express / MongoDB' },
                    { label: 'Storage', value: 'IPFS / Arweave for decentralized media' },
                    { label: 'Wallet Integration', value: 'Solana Wallet Adapter (Phantom, Solflare, etc.)' },
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col">
                      <span className="text-sm text-gray mb-1">{item.label}</span>
                      <span className="text-white font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-gray-light leading-relaxed">
                All NFT metadata is stored on decentralized storage networks (IPFS/Arweave) to ensure permanence and censorship resistance. The platform utilizes Solana&apos;s high-speed consensus mechanism for near-instant transaction finality and sub-cent transaction costs.
              </p>
            </div>
          </div>

          {/* Section 5 */}
          <div id="section-5" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">5. Tokenomics ($MAYBEART)</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-light leading-relaxed mb-6">
                The $MAYBEART token is the native utility token of the MaybeArt ecosystem, built as an SPL token on the Solana blockchain.
              </p>

              <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 mb-6">
                <h4 className="font-semibold text-white mb-4">Token Distribution</h4>
                <div className="space-y-4">
                  {[
                    { label: 'Community & Ecosystem', pct: '40%', color: 'bg-primary' },
                    { label: 'Staking Rewards', pct: '20%', color: 'bg-secondary' },
                    { label: 'Team & Advisors (2-year vesting)', pct: '15%', color: 'bg-accent-gold' },
                    { label: 'Treasury & Development', pct: '10%', color: 'bg-accent-purple' },
                    { label: 'Public Sale', pct: '10%', color: 'bg-accent-orange' },
                    { label: 'Liquidity Pool', pct: '5%', color: 'bg-green-500' },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-gray-light text-sm">{item.label}</span>
                        <span className="text-white font-semibold">{item.pct}</span>
                      </div>
                      <div className="h-2 bg-dark rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: item.pct }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 mb-6">
                <h4 className="font-semibold text-white mb-4">Token Utility</h4>
                <ul className="space-y-3">
                  {[
                    'Staking for passive yield (APY varies by lock period)',
                    'Governance voting on platform proposals and grant allocation',
                    'Reduced marketplace fees for token holders',
                    'Exclusive access to premium features and early drops',
                    'Artist grant fund contributions and voting power',
                    'Payment method for marketplace transactions',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-gray-light">
                      <span className="text-primary mt-1">&#x2022;</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Supply', value: '1,000,000,000' },
                  { label: 'Token Standard', value: 'SPL (Solana)' },
                  { label: 'Decimals', value: '9' },
                  { label: 'Initial Price', value: '$0.001' },
                ].map((item) => (
                  <div key={item.label} className="bg-dark-100 rounded-xl p-4 border border-dark-200 text-center">
                    <p className="text-sm text-gray mb-1">{item.label}</p>
                    <p className="text-white font-bold">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 6 */}
          <div id="section-6" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">6. Staking & Governance</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-light leading-relaxed mb-6">
                Token holders can stake their $MAYBEART tokens to earn rewards and participate in platform governance. Staking is the backbone of our decentralized decision-making process.
              </p>

              <div className="bg-dark-100 rounded-xl p-6 border border-dark-200 mb-6">
                <h4 className="font-semibold text-white mb-4">Staking Tiers</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { tier: 'Flexible', lock: 'No lock', apy: '5% APY', benefit: 'Basic voting rights' },
                    { tier: '30-Day Lock', lock: '30 days', apy: '12% APY', benefit: 'Enhanced voting weight' },
                    { tier: '90-Day Lock', lock: '90 days', apy: '20% APY', benefit: 'Premium features + max voting weight' },
                  ].map((item) => (
                    <div key={item.tier} className="bg-dark rounded-xl p-5 text-center">
                      <h5 className="font-bold text-primary mb-2">{item.tier}</h5>
                      <p className="text-2xl font-bold text-white mb-1">{item.apy}</p>
                      <p className="text-sm text-gray mb-2">Lock: {item.lock}</p>
                      <p className="text-xs text-gray-light">{item.benefit}</p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-gray-light leading-relaxed">
                Governance proposals can be submitted by any wallet holding at least 10,000 $MAYBEART tokens. Proposals require a quorum of 5% of staked supply and a simple majority to pass. Voting periods last 7 days, and all governance actions are recorded on-chain for transparency.
              </p>
            </div>
          </div>

          {/* Section 7 */}
          <div id="section-7" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">7. Artist Grant Program</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-light leading-relaxed mb-6">
                The MaybeArt Artist Grant Program is a cornerstone of our commitment to supporting emerging creative talent. 10% of every marketplace sale is directed to the grant fund, which is distributed through community governance.
              </p>
              <div className="space-y-4 mb-6">
                {[
                  { step: '01', title: 'Fund Accumulation', desc: '10% of each sale accumulates in the grant smart contract until the round target is reached.' },
                  { step: '02', title: 'Application Period', desc: 'Artists submit proposals detailing their project, goals, and how the grant funds will be used.' },
                  { step: '03', title: 'Community Voting', desc: 'Stakers with 100+ tokens vote for their preferred applicant. Each wallet receives one vote per round.' },
                  { step: '04', title: 'Grant Disbursement', desc: 'The winning artist receives the grant funds directly to their wallet upon round completion.' },
                ].map((item) => (
                  <div key={item.step} className="flex gap-4 bg-dark-100 rounded-xl p-5 border border-dark-200">
                    <span className="text-3xl font-bold text-primary/30">{item.step}</span>
                    <div>
                      <h4 className="font-semibold text-white mb-1">{item.title}</h4>
                      <p className="text-sm text-gray-light">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 8 */}
          <div id="section-8" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">8. Roadmap</h2>
            <div className="prose prose-invert max-w-none">
              <div className="space-y-8">
                {[
                  {
                    phase: 'Phase 1 — Foundation',
                    timeline: 'Q1 - Q2 2025',
                    status: 'Completed',
                    statusColor: 'text-green-500',
                    items: [
                      'Platform development and smart contract deployment',
                      'NFT minting and listing functionality',
                      'Wallet integration (Phantom, Solflare, etc.)',
                      '$MAYBEART token launch on Solana',
                      'Basic marketplace features (buy, sell, auction)',
                    ],
                  },
                  {
                    phase: 'Phase 2 — Growth',
                    timeline: 'Q3 - Q4 2025',
                    status: 'In Progress',
                    statusColor: 'text-primary',
                    items: [
                      'Staking system with flexible and locked tiers',
                      'Artist Grant Program launch',
                      'Physical art tokenization and shipping integration',
                      'Community governance voting system',
                      'Mobile-responsive redesign',
                    ],
                  },
                  {
                    phase: 'Phase 3 — Expansion',
                    timeline: 'Q1 - Q2 2026',
                    status: 'Upcoming',
                    statusColor: 'text-accent-gold',
                    items: [
                      'Mobile app launch (iOS & Android)',
                      'Cross-chain bridge (Ethereum, Polygon)',
                      'AI-powered art discovery and recommendations',
                      'Artist verification and curation program',
                      'Partnerships with galleries and museums',
                    ],
                  },
                  {
                    phase: 'Phase 4 — Maturity',
                    timeline: 'Q3 2026 and beyond',
                    status: 'Planned',
                    statusColor: 'text-gray',
                    items: [
                      'DAO transition for full community governance',
                      'Fractional ownership of high-value artworks',
                      'Art lending and collateralization protocols',
                      'International expansion and localization',
                      'Metaverse gallery integrations',
                    ],
                  },
                ].map((phase) => (
                  <div key={phase.phase} className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4">
                      <h3 className="text-xl font-bold text-white">{phase.phase}</h3>
                      <div className="flex items-center gap-3 mt-2 sm:mt-0">
                        <span className="text-sm text-gray">{phase.timeline}</span>
                        <span className={`text-sm font-semibold ${phase.statusColor}`}>{phase.status}</span>
                      </div>
                    </div>
                    <ul className="space-y-2">
                      {phase.items.map((item) => (
                        <li key={item} className="flex items-start gap-3 text-gray-light text-sm">
                          <span className="text-primary mt-0.5">&#x2022;</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 9 */}
          <div id="section-9" className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">9. Team & Advisors</h2>
            <div className="prose prose-invert max-w-none">
              <p className="text-gray-light leading-relaxed mb-6">
                MaybeArt is built by a team of experienced developers, designers, and art enthusiasts passionate about empowering creators through blockchain technology.
              </p>
              <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                <p className="text-gray-light leading-relaxed">
                  Detailed team information and advisory board members will be announced as the project progresses through its roadmap milestones. Our team brings collective experience from leading blockchain projects, fintech companies, and the traditional art world.
                </p>
              </div>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="bg-dark-100 rounded-2xl p-8 border border-dark-200">
            <h3 className="text-lg font-bold text-white mb-4">Disclaimer</h3>
            <p className="text-sm text-gray leading-relaxed">
              This whitepaper is provided for informational purposes only and does not constitute financial advice, an investment solicitation, or a guarantee of future performance. The $MAYBEART token is a utility token designed for use within the MaybeArt platform and should not be considered a security or investment vehicle. Token values may fluctuate, and participants should conduct their own research and consult with financial advisors before making any decisions. The roadmap and features described herein are subject to change based on market conditions, technological developments, and community feedback.
            </p>
          </div>

        </div>
      </section>
    </Layout>
  );
};

export default Whitepaper;

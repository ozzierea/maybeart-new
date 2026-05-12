import React from 'react';
import Layout from '@/components/layout/Layout';
import Link from 'next/link';

const Terms: React.FC = () => {
  return (
    <Layout
      title="Terms of Service - MaybeArt"
      description="Read the MaybeArt Terms of Service. These terms govern your use of the MaybeArt NFT marketplace platform, including buying, selling, and staking."
      keywords={['MaybeArt terms of service', 'terms and conditions', 'NFT marketplace terms', 'user agreement']}
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Terms of <span className="text-primary">Service</span>
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              Please read these terms carefully before using the MaybeArt platform.
            </p>
            <p className="text-sm text-gray mt-4">Last updated: February 1, 2025</p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 bg-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-12">

            {/* Section 1 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">1. Acceptance of Terms</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  By accessing or using the MaybeArt platform (&quot;Platform&quot;), including our website, smart contracts, and related services (collectively, the &quot;Services&quot;), you agree to be bound by these Terms of Service (&quot;Terms&quot;). If you do not agree to all of these Terms, you must not access or use the Services.
                </p>
                <p>
                  These Terms constitute a legally binding agreement between you (&quot;User,&quot; &quot;you,&quot; or &quot;your&quot;) and MaybeArt (&quot;Company,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;). We reserve the right to modify these Terms at any time. Material changes will be communicated through the Platform, and your continued use of the Services following such changes constitutes acceptance of the updated Terms.
                </p>
              </div>
            </div>

            {/* Section 2 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">2. Eligibility</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  To use the Services, you must be at least 18 years of age (or the age of legal majority in your jurisdiction) and have the legal capacity to enter into binding agreements. By using the Services, you represent and warrant that you meet these eligibility requirements.
                </p>
                <p>
                  You must not use the Services if you are located in, or a citizen or resident of, any jurisdiction where the use of blockchain-based services, cryptocurrency, or NFTs is prohibited by applicable law or regulation.
                </p>
              </div>
            </div>

            {/* Section 3 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">3. Account and Wallet</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  Access to the Platform requires connecting a compatible Solana blockchain wallet (e.g., Phantom, Solflare). You are solely responsible for maintaining the security of your wallet, including your private keys, seed phrases, and passwords. MaybeArt does not store, have access to, or have the ability to recover your private keys or wallet credentials.
                </p>
                <p>
                  You are responsible for all activity that occurs through your connected wallet on the Platform. You agree to immediately notify us if you suspect any unauthorized use of your wallet in connection with the Services.
                </p>
                <p>
                  You may optionally create a user profile with a display name, avatar, and bio. You agree that all profile information you provide is accurate and does not infringe on the rights of any third party.
                </p>
              </div>
            </div>

            {/* Section 4 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">4. NFT Marketplace</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  MaybeArt provides a platform for users to mint, list, buy, sell, and auction non-fungible tokens (&quot;NFTs&quot;) representing digital and physical artwork. The following terms apply to marketplace activities:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><span className="text-white font-medium">Minting:</span> By minting an NFT on the Platform, you represent and warrant that you are the original creator of the underlying artwork or have all necessary rights and permissions to tokenize and sell it.</li>
                  <li><span className="text-white font-medium">Listing:</span> You may list NFTs for sale at a fixed price or through an auction mechanism. All prices are denominated in SOL or $MAYBEART tokens as specified.</li>
                  <li><span className="text-white font-medium">Purchases:</span> All purchases are final once confirmed on the Solana blockchain. We do not offer refunds for completed transactions unless required by applicable law.</li>
                  <li><span className="text-white font-medium">Royalties:</span> Creators may set royalty percentages (up to 10%) that are automatically enforced on secondary sales through the Platform&apos;s smart contracts.</li>
                  <li><span className="text-white font-medium">Physical Artwork:</span> For tokenized physical artwork, the NFT represents a claim to the physical item. Shipping, handling, and delivery terms are agreed upon between buyer and seller. MaybeArt facilitates but does not guarantee physical delivery.</li>
                </ul>
              </div>
            </div>

            {/* Section 5 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">5. Fees</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  The following fees apply to transactions on the Platform:
                </p>
                <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
                  <ul className="space-y-3">
                    <li className="flex justify-between items-center">
                      <span className="text-gray">Marketplace Fee</span>
                      <span className="text-white font-semibold">2.5% per sale</span>
                    </li>
                    <li className="flex justify-between items-center">
                      <span className="text-gray">Artist Grant Contribution</span>
                      <span className="text-white font-semibold">10% per sale</span>
                    </li>
                    <li className="flex justify-between items-center">
                      <span className="text-gray">Creator Royalties</span>
                      <span className="text-white font-semibold">Up to 10% (set by creator)</span>
                    </li>
                    <li className="flex justify-between items-center">
                      <span className="text-gray">Network Transaction Fees</span>
                      <span className="text-white font-semibold">Solana gas fees (minimal)</span>
                    </li>
                  </ul>
                </div>
                <p>
                  We reserve the right to modify fee structures with prior notice to users. Updated fee schedules will be posted on the Platform and take effect 30 days after publication.
                </p>
              </div>
            </div>

            {/* Section 6 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">6. $MAYBEART Token and Staking</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  The $MAYBEART token is a utility token used within the Platform ecosystem. Tokens can be staked to earn rewards and participate in governance. By using the staking features, you acknowledge and agree to the following:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Staked tokens may be subject to lock-up periods during which they cannot be withdrawn.</li>
                  <li>Staking rewards (APY) are estimates and may vary based on network conditions and total staked supply.</li>
                  <li>The $MAYBEART token is a utility token and should not be considered a security, investment, or financial instrument.</li>
                  <li>Token values may fluctuate significantly. You accept full responsibility for any financial risk associated with purchasing, holding, or staking tokens.</li>
                  <li>We make no guarantees regarding the future value, liquidity, or utility of the $MAYBEART token.</li>
                </ul>
              </div>
            </div>

            {/* Section 7 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">7. Artist Grant Program</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  The Artist Grant Program is funded by a portion of marketplace sales and governed by community voting. By participating in the grant program (as an applicant or voter), you agree to the following:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Grant decisions are made by community vote and are final.</li>
                  <li>Voting requires staking a minimum of 100 $MAYBEART tokens.</li>
                  <li>Each wallet is limited to one vote per grant round. Votes are irrevocable once submitted.</li>
                  <li>Grant recipients are expected to use funds for the purposes described in their application.</li>
                  <li>MaybeArt reserves the right to modify, suspend, or discontinue the grant program at any time.</li>
                </ul>
              </div>
            </div>

            {/* Section 8 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">8. Intellectual Property</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  Artists retain full ownership of the intellectual property rights to the artwork underlying their NFTs unless explicitly transferred. Purchasing an NFT grants the buyer ownership of the token and the right to display, resell, or transfer the NFT, but does not transfer the underlying copyright or intellectual property rights unless specifically stated by the creator.
                </p>
                <p>
                  You agree not to mint, list, or sell any content that infringes on the intellectual property rights of any third party. MaybeArt reserves the right to remove any content that we reasonably believe violates intellectual property rights, without prior notice.
                </p>
                <p>
                  The MaybeArt name, logo, and all related branding are the property of MaybeArt and may not be used without our prior written consent.
                </p>
              </div>
            </div>

            {/* Section 9 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">9. Prohibited Conduct</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  You agree not to engage in any of the following prohibited activities:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Minting or selling NFTs containing content you do not own or have rights to</li>
                  <li>Creating, distributing, or promoting fraudulent, misleading, or deceptive content</li>
                  <li>Engaging in wash trading, market manipulation, or artificial inflation of prices or volume</li>
                  <li>Attempting to circumvent, disable, or interfere with the Platform&apos;s security features</li>
                  <li>Using bots, scripts, or automated tools to interact with the Platform without authorization</li>
                  <li>Creating multiple wallets to manipulate voting, grants, or other Platform features</li>
                  <li>Uploading content that is illegal, harmful, threatening, abusive, harassing, defamatory, or objectionable</li>
                  <li>Violating any applicable local, national, or international law or regulation</li>
                  <li>Using the Platform for money laundering, terrorist financing, or other illicit purposes</li>
                </ul>
              </div>
            </div>

            {/* Section 10 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">10. Disclaimers and Limitation of Liability</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p className="uppercase text-sm">
                  The Services are provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind, either express or implied. To the fullest extent permitted by applicable law, MaybeArt disclaims all warranties, including implied warranties of merchantability, fitness for a particular purpose, and non-infringement.
                </p>
                <p>
                  MaybeArt does not guarantee that the Services will be uninterrupted, error-free, or secure. We are not responsible for any loss or damage arising from your use of the Services, including but not limited to:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Loss of cryptocurrency, tokens, or NFTs due to wallet compromise, smart contract bugs, or blockchain issues</li>
                  <li>Fluctuations in the value of NFTs, $MAYBEART tokens, or other digital assets</li>
                  <li>Unauthorized access to your account or wallet</li>
                  <li>Errors, interruptions, or downtime of the Platform or Solana blockchain</li>
                  <li>Actions or omissions of third parties, including other users</li>
                </ul>
                <p>
                  In no event shall MaybeArt&apos;s total aggregate liability exceed the greater of (a) the amount of fees paid by you to MaybeArt in the twelve (12) months preceding the claim, or (b) one hundred U.S. dollars ($100).
                </p>
              </div>
            </div>

            {/* Section 11 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">11. Indemnification</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  You agree to indemnify, defend, and hold harmless MaybeArt, its affiliates, officers, directors, employees, agents, and licensors from and against any and all claims, liabilities, damages, losses, costs, and expenses (including reasonable attorneys&apos; fees) arising out of or related to: (a) your use of the Services; (b) your violation of these Terms; (c) your violation of any rights of another party; or (d) your content or NFTs listed on the Platform.
                </p>
              </div>
            </div>

            {/* Section 12 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">12. Termination</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  We may suspend or terminate your access to the Services at any time, with or without cause, and with or without notice. Upon termination, your right to use the Services ceases immediately. Any NFTs, tokens, or other assets in your wallet remain in your possession on the blockchain, but you may no longer access Platform-specific features.
                </p>
                <p>
                  You may cease using the Services at any time by disconnecting your wallet. Sections of these Terms that by their nature should survive termination shall survive, including but not limited to intellectual property provisions, disclaimers, indemnification, and limitation of liability.
                </p>
              </div>
            </div>

            {/* Section 13 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">13. Governing Law and Dispute Resolution</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which MaybeArt is incorporated, without regard to its conflict of law provisions. Any disputes arising out of or related to these Terms or the Services shall be resolved through binding arbitration in accordance with the rules of a recognized arbitration institution, except that either party may seek injunctive relief in any court of competent jurisdiction.
                </p>
                <p>
                  You agree to waive any right to participate in a class action lawsuit or class-wide arbitration against MaybeArt.
                </p>
              </div>
            </div>

            {/* Section 14 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">14. General Provisions</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  <span className="text-white font-medium">Entire Agreement:</span> These Terms, together with our <Link href="/privacy" className="text-primary hover:text-primary-light">Privacy Policy</Link> and <Link href="/cookies" className="text-primary hover:text-primary-light">Cookies Policy</Link>, constitute the entire agreement between you and MaybeArt regarding the Services.
                </p>
                <p>
                  <span className="text-white font-medium">Severability:</span> If any provision of these Terms is found to be unenforceable, the remaining provisions shall remain in full force and effect.
                </p>
                <p>
                  <span className="text-white font-medium">Waiver:</span> Our failure to enforce any right or provision of these Terms shall not constitute a waiver of such right or provision.
                </p>
                <p>
                  <span className="text-white font-medium">Assignment:</span> You may not assign or transfer your rights under these Terms without our prior written consent. We may assign our rights without restriction.
                </p>
              </div>
            </div>

            {/* Section 15 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">15. Contact Information</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  If you have any questions about these Terms of Service, please contact us:
                </p>
                <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
                  <ul className="space-y-2">
                    <li className="flex items-center gap-3">
                      <span className="text-gray">Email:</span>
                      <a href="mailto:info@maybeart.io" className="text-primary hover:text-primary-light">info@maybeart.io</a>
                    </li>
                    <li className="flex items-center gap-3">
                      <span className="text-gray">Support:</span>
                      <Link href="/support" className="text-primary hover:text-primary-light">maybeart.io/support</Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Terms;

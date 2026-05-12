import React from 'react';
import Layout from '@/components/layout/Layout';
import Link from 'next/link';

const Privacy: React.FC = () => {
  return (
    <Layout
      title="Privacy Policy - MaybeArt"
      description="MaybeArt Privacy Policy. Learn how we collect, use, and protect your personal information when you use our NFT marketplace platform."
      keywords={['MaybeArt privacy policy', 'data protection', 'personal information', 'NFT marketplace privacy']}
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Privacy <span className="text-primary">Policy</span>
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              Your privacy is important to us. This policy explains how we handle your data.
            </p>
            <p className="text-sm text-gray mt-4">Last updated: February 1, 2025</p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 bg-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-12">

            {/* Introduction */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">Introduction</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  MaybeArt (&quot;Company,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) is committed to protecting the privacy and security of your personal information. This Privacy Policy describes how we collect, use, disclose, and safeguard information when you visit our website and use our NFT marketplace platform (collectively, the &quot;Services&quot;).
                </p>
                <p>
                  By using the Services, you consent to the data practices described in this policy. If you do not agree with the terms of this Privacy Policy, please do not access or use the Services.
                </p>
              </div>
            </div>

            {/* Section 1 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">1. Information We Collect</h2>
              <div className="space-y-6 text-gray-light leading-relaxed">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">1.1 Information You Provide</h3>
                  <p className="mb-3">We collect information that you voluntarily provide to us, including:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li><span className="text-white font-medium">Wallet Address:</span> Your public Solana wallet address, which is required to use the Platform.</li>
                    <li><span className="text-white font-medium">Profile Information:</span> Display name, avatar, bio, and other optional profile details you choose to provide.</li>
                    <li><span className="text-white font-medium">NFT Content:</span> Artwork, metadata, titles, descriptions, and other content you upload or create on the Platform.</li>
                    <li><span className="text-white font-medium">Communications:</span> Messages, feedback, and correspondence you send to us through support channels.</li>
                    <li><span className="text-white font-medium">Email Address:</span> If you subscribe to our newsletter or contact our support team.</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">1.2 Information Collected Automatically</h3>
                  <p className="mb-3">When you access the Services, we may automatically collect certain information, including:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li><span className="text-white font-medium">Device Information:</span> Browser type, operating system, device type, and screen resolution.</li>
                    <li><span className="text-white font-medium">Usage Data:</span> Pages visited, time spent on pages, click patterns, and navigation paths.</li>
                    <li><span className="text-white font-medium">Log Data:</span> IP address, access times, referring URLs, and error logs.</li>
                    <li><span className="text-white font-medium">Cookies and Tracking:</span> Information collected through cookies, web beacons, and similar technologies (see our <Link href="/cookies" className="text-primary hover:text-primary-light">Cookies Policy</Link>).</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">1.3 Blockchain Information</h3>
                  <p>
                    Please note that blockchain transactions are public by nature. When you engage in transactions on the Solana blockchain through our Platform (minting, buying, selling, staking, voting), your wallet address and transaction details are publicly recorded on the blockchain and are accessible to anyone. This information is not controlled by MaybeArt and cannot be deleted or modified.
                  </p>
                </div>
              </div>
            </div>

            {/* Section 2 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">2. How We Use Your Information</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>We use the information we collect for the following purposes:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { title: 'Platform Operations', desc: 'To provide, maintain, and improve the Services, including processing transactions, managing listings, and facilitating staking and voting.' },
                    { title: 'User Experience', desc: 'To personalize your experience, display relevant content, and provide customer support.' },
                    { title: 'Security', desc: 'To detect, prevent, and address fraud, abuse, security risks, and technical issues.' },
                    { title: 'Communications', desc: 'To send service-related notifications, respond to inquiries, and provide updates about the Platform.' },
                    { title: 'Analytics', desc: 'To analyze usage patterns, measure the effectiveness of features, and make data-driven improvements.' },
                    { title: 'Legal Compliance', desc: 'To comply with applicable laws, regulations, and legal processes.' },
                  ].map((item) => (
                    <div key={item.title} className="bg-dark-100 rounded-xl p-4 border border-dark-200">
                      <h4 className="font-semibold text-white mb-2">{item.title}</h4>
                      <p className="text-sm text-gray">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Section 3 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">3. How We Share Your Information</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  We do not sell your personal information. We may share your information in the following limited circumstances:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><span className="text-white font-medium">Public Profile:</span> Your display name, avatar, and wallet address are publicly visible on the Platform to facilitate marketplace interactions.</li>
                  <li><span className="text-white font-medium">Service Providers:</span> We may share information with trusted third-party service providers who assist us in operating the Platform (e.g., hosting, analytics, customer support), subject to confidentiality agreements.</li>
                  <li><span className="text-white font-medium">Legal Requirements:</span> We may disclose information if required by law, regulation, legal process, or governmental request.</li>
                  <li><span className="text-white font-medium">Business Transfers:</span> In connection with a merger, acquisition, or sale of assets, your information may be transferred to the acquiring entity.</li>
                  <li><span className="text-white font-medium">Consent:</span> We may share information with your explicit consent or at your direction.</li>
                  <li><span className="text-white font-medium">Aggregate Data:</span> We may share anonymized, aggregated data that cannot be used to identify you for research, marketing, or analytical purposes.</li>
                </ul>
              </div>
            </div>

            {/* Section 4 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">4. Data Security</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  We implement industry-standard technical and organizational security measures to protect your personal information, including:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Encryption of data in transit using TLS/SSL protocols</li>
                  <li>Encryption of sensitive data at rest</li>
                  <li>Regular security assessments and vulnerability testing</li>
                  <li>Access controls limiting employee access to personal data on a need-to-know basis</li>
                  <li>Secure infrastructure hosted on reputable cloud service providers</li>
                </ul>
                <p>
                  However, no method of transmission over the Internet or method of electronic storage is 100% secure. While we strive to protect your information, we cannot guarantee its absolute security. You are responsible for maintaining the security of your wallet and private keys.
                </p>
              </div>
            </div>

            {/* Section 5 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">5. Data Retention</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  We retain your personal information for as long as necessary to provide the Services and fulfill the purposes described in this policy. Specifically:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><span className="text-white font-medium">Account Data:</span> Retained for as long as your account is active or as needed to provide Services.</li>
                  <li><span className="text-white font-medium">Transaction Records:</span> Retained for a minimum of 5 years to comply with legal and regulatory requirements.</li>
                  <li><span className="text-white font-medium">Communications:</span> Retained for 2 years after the last interaction.</li>
                  <li><span className="text-white font-medium">Analytics Data:</span> Retained in anonymized form for up to 3 years.</li>
                </ul>
                <p>
                  Blockchain transactions are permanent and cannot be deleted. On-chain data associated with your wallet address will persist indefinitely on the Solana blockchain.
                </p>
              </div>
            </div>

            {/* Section 6 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">6. Your Rights</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  Depending on your location and applicable data protection laws, you may have the following rights regarding your personal information:
                </p>
                <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                  <ul className="space-y-3">
                    {[
                      { right: 'Access', desc: 'Request a copy of the personal information we hold about you.' },
                      { right: 'Correction', desc: 'Request correction of inaccurate or incomplete personal information.' },
                      { right: 'Deletion', desc: 'Request deletion of your personal information, subject to legal retention requirements.' },
                      { right: 'Portability', desc: 'Request a portable copy of your data in a structured, machine-readable format.' },
                      { right: 'Objection', desc: 'Object to the processing of your personal information for certain purposes.' },
                      { right: 'Restriction', desc: 'Request restriction of processing in certain circumstances.' },
                      { right: 'Withdraw Consent', desc: 'Withdraw consent at any time where processing is based on your consent.' },
                    ].map((item) => (
                      <li key={item.right} className="flex items-start gap-3">
                        <span className="text-primary font-semibold min-w-[120px]">{item.right}:</span>
                        <span>{item.desc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p>
                  To exercise any of these rights, please contact us at <a href="mailto:info@maybeart.io" className="text-primary hover:text-primary-light">info@maybeart.io</a>. We will respond to your request within 30 days. Please note that certain rights may be limited where we have legal obligations to retain data or where blockchain data is involved.
                </p>
              </div>
            </div>

            {/* Section 7 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">7. International Data Transfers</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  Your information may be transferred to and processed in countries other than your country of residence. These countries may have different data protection laws. Where we transfer data internationally, we implement appropriate safeguards in accordance with applicable law, including standard contractual clauses or other recognized transfer mechanisms.
                </p>
              </div>
            </div>

            {/* Section 8 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">8. Third-Party Services</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  The Services may contain links to third-party websites, services, or applications that are not operated by us. This Privacy Policy does not apply to third-party services. We encourage you to review the privacy policies of any third-party services you access through our Platform. We are not responsible for the privacy practices of third parties, including blockchain explorers, wallet providers, or decentralized exchanges.
                </p>
              </div>
            </div>

            {/* Section 9 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">9. Children&apos;s Privacy</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  The Services are not intended for individuals under the age of 18. We do not knowingly collect personal information from children under 18. If we become aware that we have collected personal information from a child under 18, we will take steps to delete such information promptly. If you believe we have inadvertently collected information from a minor, please contact us at <a href="mailto:info@maybeart.io" className="text-primary hover:text-primary-light">info@maybeart.io</a>.
                </p>
              </div>
            </div>

            {/* Section 10 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">10. Changes to This Policy</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or other factors. When we make material changes, we will notify you by posting the updated policy on the Platform with a revised &quot;Last updated&quot; date. We may also notify you via email or through a prominent notice on the Platform. Your continued use of the Services after any changes indicates your acceptance of the updated policy.
                </p>
              </div>
            </div>

            {/* Section 11 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">11. Contact Us</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:
                </p>
                <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
                  <ul className="space-y-2">
                    <li className="flex items-center gap-3">
                      <span className="text-gray">Privacy Inquiries:</span>
                      <a href="mailto:info@maybeart.io" className="text-primary hover:text-primary-light">info@maybeart.io</a>
                    </li>
                    <li className="flex items-center gap-3">
                      <span className="text-gray">General Support:</span>
                      <a href="mailto:info@maybeart.io" className="text-primary hover:text-primary-light">info@maybeart.io</a>
                    </li>
                    <li className="flex items-center gap-3">
                      <span className="text-gray">Help Center:</span>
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

export default Privacy;

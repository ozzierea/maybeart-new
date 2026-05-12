import React from 'react';
import Layout from '@/components/layout/Layout';
import Link from 'next/link';

const Cookies: React.FC = () => {
  return (
    <Layout
      title="Cookies Policy - MaybeArt"
      description="MaybeArt Cookies Policy. Learn about how we use cookies and similar tracking technologies on our NFT marketplace platform."
      keywords={['MaybeArt cookies policy', 'cookie usage', 'tracking technologies', 'web cookies']}
    >
      {/* Hero Section */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Cookies <span className="text-primary">Policy</span>
            </h1>
            <p className="text-gray-light max-w-2xl mx-auto">
              How we use cookies and similar technologies on our platform.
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
                  This Cookies Policy explains how MaybeArt (&quot;Company,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) uses cookies and similar tracking technologies when you visit our website and use our platform. This policy should be read in conjunction with our <Link href="/privacy" className="text-primary hover:text-primary-light">Privacy Policy</Link>.
                </p>
                <p>
                  By continuing to use our platform, you consent to the use of cookies as described in this policy. You can manage your cookie preferences at any time using the methods described below.
                </p>
              </div>
            </div>

            {/* Section 1 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">1. What Are Cookies?</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  Cookies are small text files that are placed on your device (computer, smartphone, or tablet) when you visit a website. They are widely used to make websites work more efficiently, provide a better user experience, and give website operators information about how their site is being used.
                </p>
                <p>
                  Cookies can be &quot;persistent&quot; or &quot;session&quot; cookies. Persistent cookies remain on your device after you close your browser until they expire or you delete them. Session cookies are temporary and are deleted when you close your browser.
                </p>
              </div>
            </div>

            {/* Section 2 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">2. Types of Cookies We Use</h2>
              <div className="space-y-6 text-gray-light leading-relaxed">
                <p>We use the following categories of cookies on our platform:</p>

                {/* Cookie Type Cards */}
                <div className="space-y-4">
                  {/* Essential Cookies */}
                  <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-white">Essential Cookies</h3>
                      <span className="text-xs font-medium text-green-500 bg-green-500/10 px-3 py-1 rounded-full">Always Active</span>
                    </div>
                    <p className="text-gray-light mb-4">
                      These cookies are strictly necessary for the Platform to function and cannot be disabled. They are set in response to actions you take, such as connecting your wallet, setting preferences, or navigating the site.
                    </p>
                    <div className="bg-dark rounded-lg p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-gray">
                            <th className="text-left pb-2 font-medium">Cookie</th>
                            <th className="text-left pb-2 font-medium">Purpose</th>
                            <th className="text-left pb-2 font-medium">Duration</th>
                          </tr>
                        </thead>
                        <tbody className="text-gray-light">
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">maybeart_token</td>
                            <td className="py-2">Authentication session token</td>
                            <td className="py-2">Session</td>
                          </tr>
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">wallet_connected</td>
                            <td className="py-2">Wallet connection state</td>
                            <td className="py-2">Session</td>
                          </tr>
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">cookie_consent</td>
                            <td className="py-2">Stores your cookie preferences</td>
                            <td className="py-2">1 year</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Functional Cookies */}
                  <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-white">Functional Cookies</h3>
                      <span className="text-xs font-medium text-accent-gold bg-accent-gold/10 px-3 py-1 rounded-full">Optional</span>
                    </div>
                    <p className="text-gray-light mb-4">
                      These cookies enable enhanced functionality and personalization, such as remembering your display preferences, language settings, and recently viewed items. If you disable these cookies, some features may not work as intended.
                    </p>
                    <div className="bg-dark rounded-lg p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-gray">
                            <th className="text-left pb-2 font-medium">Cookie</th>
                            <th className="text-left pb-2 font-medium">Purpose</th>
                            <th className="text-left pb-2 font-medium">Duration</th>
                          </tr>
                        </thead>
                        <tbody className="text-gray-light">
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">theme_pref</td>
                            <td className="py-2">Display theme preferences</td>
                            <td className="py-2">1 year</td>
                          </tr>
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">view_mode</td>
                            <td className="py-2">Gallery view mode (grid/list)</td>
                            <td className="py-2">30 days</td>
                          </tr>
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">recent_views</td>
                            <td className="py-2">Recently viewed NFTs</td>
                            <td className="py-2">7 days</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Analytics Cookies */}
                  <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-white">Analytics Cookies</h3>
                      <span className="text-xs font-medium text-accent-gold bg-accent-gold/10 px-3 py-1 rounded-full">Optional</span>
                    </div>
                    <p className="text-gray-light mb-4">
                      These cookies help us understand how visitors interact with the Platform by collecting and reporting information anonymously. This data helps us improve the user experience and Platform performance.
                    </p>
                    <div className="bg-dark rounded-lg p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-gray">
                            <th className="text-left pb-2 font-medium">Cookie</th>
                            <th className="text-left pb-2 font-medium">Purpose</th>
                            <th className="text-left pb-2 font-medium">Duration</th>
                          </tr>
                        </thead>
                        <tbody className="text-gray-light">
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">_ga</td>
                            <td className="py-2">Google Analytics - unique visitor ID</td>
                            <td className="py-2">2 years</td>
                          </tr>
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">_ga_*</td>
                            <td className="py-2">Google Analytics - session data</td>
                            <td className="py-2">2 years</td>
                          </tr>
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">_gid</td>
                            <td className="py-2">Google Analytics - daily unique visitors</td>
                            <td className="py-2">24 hours</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Marketing Cookies */}
                  <div className="bg-dark-100 rounded-xl p-6 border border-dark-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-white">Marketing Cookies</h3>
                      <span className="text-xs font-medium text-accent-gold bg-accent-gold/10 px-3 py-1 rounded-full">Optional</span>
                    </div>
                    <p className="text-gray-light mb-4">
                      These cookies may be set through our Platform by advertising partners to build a profile of your interests and show you relevant content on other sites. They do not directly store personal information but are based on uniquely identifying your browser and device.
                    </p>
                    <div className="bg-dark rounded-lg p-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-gray">
                            <th className="text-left pb-2 font-medium">Cookie</th>
                            <th className="text-left pb-2 font-medium">Purpose</th>
                            <th className="text-left pb-2 font-medium">Duration</th>
                          </tr>
                        </thead>
                        <tbody className="text-gray-light">
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">_fbp</td>
                            <td className="py-2">Facebook Pixel tracking</td>
                            <td className="py-2">3 months</td>
                          </tr>
                          <tr className="border-t border-dark-200">
                            <td className="py-2 font-mono text-xs text-primary">_twclid</td>
                            <td className="py-2">Twitter/X click identifier</td>
                            <td className="py-2">2 years</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">3. Local Storage and Similar Technologies</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  In addition to cookies, we use local storage and session storage in your browser to store certain information necessary for the Platform to function correctly. This includes:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><span className="text-white font-medium">Authentication tokens:</span> Used to maintain your login session securely.</li>
                  <li><span className="text-white font-medium">Wallet state:</span> Information about your connected wallet for seamless reconnection.</li>
                  <li><span className="text-white font-medium">User preferences:</span> Display settings and filter preferences for a personalized experience.</li>
                  <li><span className="text-white font-medium">Cache data:</span> Temporarily stored data to improve page load times and reduce network requests.</li>
                </ul>
                <p>
                  Unlike cookies, local storage data does not expire automatically and remains until explicitly cleared by you or the application.
                </p>
              </div>
            </div>

            {/* Section 4 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">4. Managing Your Cookie Preferences</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  You have the right to decide whether to accept or reject cookies (except essential cookies, which are necessary for the Platform to function). You can manage your cookie preferences in the following ways:
                </p>

                <div className="space-y-4">
                  <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
                    <h4 className="font-semibold text-white mb-2">Browser Settings</h4>
                    <p className="text-sm text-gray">
                      Most web browsers allow you to control cookies through their settings. You can typically set your browser to block or delete cookies, or to alert you when a cookie is being set. The process varies by browser:
                    </p>
                    <ul className="mt-3 space-y-1 text-sm text-gray-light">
                      <li>Chrome: Settings &gt; Privacy and security &gt; Cookies and other site data</li>
                      <li>Firefox: Settings &gt; Privacy &amp; Security &gt; Cookies and Site Data</li>
                      <li>Safari: Preferences &gt; Privacy &gt; Manage Website Data</li>
                      <li>Edge: Settings &gt; Cookies and site permissions &gt; Cookies and site data</li>
                    </ul>
                  </div>

                  <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
                    <h4 className="font-semibold text-white mb-2">Opt-Out of Analytics</h4>
                    <p className="text-sm text-gray">
                      You can opt out of Google Analytics by installing the Google Analytics Opt-out Browser Add-on, available at <span className="text-primary">tools.google.com/dlpage/gaoptout</span>. This prevents Google Analytics from collecting data about your visits.
                    </p>
                  </div>

                  <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
                    <h4 className="font-semibold text-white mb-2">Do Not Track</h4>
                    <p className="text-sm text-gray">
                      Some browsers offer a &quot;Do Not Track&quot; (DNT) feature. While there is no industry standard for how DNT signals should be handled, we respect your browser&apos;s DNT setting when possible and will limit non-essential tracking accordingly.
                    </p>
                  </div>
                </div>

                <div className="bg-primary/5 border border-primary/20 rounded-xl p-5">
                  <p className="text-sm text-gray-light">
                    <span className="text-white font-medium">Please note:</span> Blocking or deleting essential cookies may prevent you from using certain features of the Platform, such as wallet connection and authentication. Disabling functional cookies may result in a less personalized experience.
                  </p>
                </div>
              </div>
            </div>

            {/* Section 5 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">5. Third-Party Cookies</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  Some cookies on our Platform are set by third-party services that appear on our pages. We do not control these third-party cookies and they are subject to the respective third party&apos;s privacy and cookies policies. Third parties that may set cookies through our Platform include:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><span className="text-white font-medium">Google Analytics:</span> Web analytics service for measuring Platform usage and performance.</li>
                  <li><span className="text-white font-medium">Social Media Platforms:</span> Facebook, Twitter/X, and other social platforms may set cookies when you interact with social sharing features.</li>
                  <li><span className="text-white font-medium">Content Delivery Networks:</span> CDN providers may use cookies to optimize content delivery and performance.</li>
                </ul>
              </div>
            </div>

            {/* Section 6 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">6. Updates to This Policy</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  We may update this Cookies Policy from time to time to reflect changes in our use of cookies or for other operational, legal, or regulatory reasons. When we make changes, we will update the &quot;Last updated&quot; date at the top of this page. We encourage you to review this policy periodically to stay informed about how we use cookies.
                </p>
              </div>
            </div>

            {/* Section 7 */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">7. Contact Us</h2>
              <div className="space-y-4 text-gray-light leading-relaxed">
                <p>
                  If you have any questions about our use of cookies or this Cookies Policy, please contact us:
                </p>
                <div className="bg-dark-100 rounded-xl p-5 border border-dark-200">
                  <ul className="space-y-2">
                    <li className="flex items-center gap-3">
                      <span className="text-gray">Email:</span>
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

            {/* Related Policies */}
            <div className="bg-dark-100 rounded-2xl p-8 border border-dark-200">
              <h3 className="text-lg font-bold text-white mb-4">Related Policies</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Link href="/privacy" className="flex items-center gap-3 p-4 bg-dark rounded-xl hover:bg-dark-200 transition-colors group">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                    </svg>
                  </div>
                  <div>
                    <span className="text-white font-medium group-hover:text-primary transition-colors">Privacy Policy</span>
                    <p className="text-xs text-gray">How we handle your data</p>
                  </div>
                </Link>
                <Link href="/terms" className="flex items-center gap-3 p-4 bg-dark rounded-xl hover:bg-dark-200 transition-colors group">
                  <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center">
                    <svg className="w-5 h-5 text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                  </div>
                  <div>
                    <span className="text-white font-medium group-hover:text-secondary transition-colors">Terms of Service</span>
                    <p className="text-xs text-gray">Platform terms and conditions</p>
                  </div>
                </Link>
              </div>
            </div>

          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Cookies;

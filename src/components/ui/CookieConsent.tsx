import React, { useState, useEffect } from 'react';
import Link from 'next/link';

const CookieConsent: React.FC = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('maybeart_cookie_consent');
    if (!consent) {
      // Small delay so it doesn't flash on page load
      const timer = setTimeout(() => setShow(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('maybeart_cookie_consent', 'accepted');
    setShow(false);
  };

  const handleReject = () => {
    localStorage.setItem('maybeart_cookie_consent', 'rejected');
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[60] p-4 animate-fadeIn">
      <div className="max-w-4xl mx-auto bg-dark-100 border border-dark-200 rounded-2xl p-6 shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
          <div className="flex-1">
            <h3 className="text-white font-semibold mb-1">We use cookies</h3>
            <p className="text-sm text-gray">
              We use cookies to improve your experience on MaybeArt. By continuing, you agree to our{' '}
              <Link href="/terms" className="text-primary hover:underline">Terms of Service</Link>,{' '}
              <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>, and{' '}
              <Link href="/cookies" className="text-primary hover:underline">Cookie Policy</Link>.
            </p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <button
              onClick={handleReject}
              className="px-5 py-2.5 text-sm font-medium text-gray hover:text-white border border-dark-200 hover:border-gray rounded-xl transition-colors"
            >
              Reject
            </button>
            <button
              onClick={handleAccept}
              className="px-5 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary-dark rounded-xl transition-colors"
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;

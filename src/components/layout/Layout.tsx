import React from 'react';
import SEO from '../SEO';
import Navbar from './Navbar';
import Footer from './Footer';
import CookieConsent from '../ui/CookieConsent';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  image?: string;
  keywords?: string[];
  noIndex?: boolean;
  type?: 'website' | 'article' | 'product';
  product?: {
    name: string;
    price: number;
    currency: string;
    image: string;
    seller: string;
    category: string;
  };
}

const Layout: React.FC<LayoutProps> = ({
  children,
  title,
  description,
  image,
  keywords,
  noIndex,
  type,
  product,
}) => {
  return (
    <>
      <SEO
        title={title}
        description={description}
        image={image}
        keywords={keywords}
        noIndex={noIndex}
        type={type}
        product={product}
      />

      <div className="min-h-screen flex flex-col bg-dark">
        {/* Navbar */}
        <Navbar />

        {/* Main Content */}
        <main className="flex-grow pt-20">
          {children}
        </main>

        {/* Footer */}
        <Footer />

        {/* Cookie Consent */}
        <CookieConsent />
      </div>
    </>
  );
};

export default Layout;

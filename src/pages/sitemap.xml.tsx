import { GetServerSideProps } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://maybeart.io';

function generateSiteMap(nfts: string[], auctions: string[]) {
  const currentDate = new Date().toISOString();

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <!-- Static Pages -->
  <url>
    <loc>${SITE_URL}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_URL}/gallery</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/auctions</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/staking</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE_URL}/grants</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE_URL}/buy-tokens</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${SITE_URL}/whitepaper</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${SITE_URL}/support</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
  <url>
    <loc>${SITE_URL}/terms</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${SITE_URL}/privacy</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${SITE_URL}/cookies</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>

  <!-- Dynamic NFT Pages -->
  ${nfts
    .map(
      (id) => `
  <url>
    <loc>${SITE_URL}/nft/${id}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`
    )
    .join('')}

  <!-- Dynamic Auction Pages -->
  ${auctions
    .map(
      (id) => `
  <url>
    <loc>${SITE_URL}/auction/${id}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.85</priority>
  </url>`
    )
    .join('')}
</urlset>`;
}

function SiteMap() {
  // getServerSideProps handles the response
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  // Fetch NFT and auction IDs from API
  const nftIds: string[] = [];
  const auctionIds: string[] = [];

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL!;

    const [nftsRes, auctionsRes] = await Promise.all([
      fetch(`${apiUrl}/nfts?limit=100`).catch(() => null),
      fetch(`${apiUrl}/auctions?limit=100`).catch(() => null),
    ]);

    if (nftsRes?.ok) {
      const nftsData = await nftsRes.json();
      if (nftsData.data?.length) {
        nftsData.data.forEach((nft: { _id: string }) => nftIds.push(nft._id));
      }
    }

    if (auctionsRes?.ok) {
      const auctionsData = await auctionsRes.json();
      if (auctionsData.data?.length) {
        auctionsData.data.forEach((auction: { _id: string }) => auctionIds.push(auction._id));
      }
    }
  } catch {
    // Empty sitemap if API fails
  }

  const sitemap = generateSiteMap(nftIds, auctionIds);

  res.setHeader('Content-Type', 'text/xml');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate');
  res.write(sitemap);
  res.end();

  return {
    props: {},
  };
};

export default SiteMap;

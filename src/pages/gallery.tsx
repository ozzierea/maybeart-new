import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/layout/Layout';
import NFTCard from '@/components/ui/NFTCard';
import Button from '@/components/ui/Button';
import type { NFT } from '@/data/dummyData';
import { nftService } from '@/services/api';
import { FiSearch, FiFilter, FiGrid, FiList, FiChevronDown, FiX } from 'react-icons/fi';

// J46: Default show 10 NFTs, load more in batches
const ITEMS_PER_PAGE = 10;

const Gallery: React.FC = () => {
  const router = useRouter();
  const [nfts, setNfts] = useState<NFT[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      nftService.getAll(),
      nftService.getCategories(),
    ]).then(([nftData, cats]) => {
      setNfts(nftData);
      setCategories(cats);
    }).finally(() => setLoading(false));
  }, []);

  // State for filters
  const [searchQuery, setSearchQuery] = useState('');

  // G32/G33: Read search query param from URL (e.g. /gallery?search=QUERY)
  useEffect(() => {
    const { search } = router.query;
    if (search && typeof search === 'string') {
      setSearchQuery(search);
    }
  }, [router.query]);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedType, setSelectedType] = useState<'all' | 'digital' | 'physical'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'price-low' | 'price-high'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 1000 });

  // Filter and sort NFTs
  const filteredNFTs = useMemo(() => {
    let result = [...nfts];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (nft) =>
          nft.title.toLowerCase().includes(query) ||
          (nft.artist?.name || '').toLowerCase().includes(query) ||
          nft.description.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (selectedCategory !== 'All') {
      result = result.filter((nft) => nft.category === selectedCategory);
    }

    // Type filter
    if (selectedType !== 'all') {
      result = result.filter((nft) => nft.type === selectedType);
    }

    // Price range filter
    result = result.filter(
      (nft) => nft.price >= priceRange.min && nft.price <= priceRange.max
    );

    // Sort
    switch (sortBy) {
      case 'newest':
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'oldest':
        result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
    }

    return result;
  }, [nfts, searchQuery, selectedCategory, selectedType, sortBy, priceRange]);

  // Clear all filters
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedType('all');
    setSortBy('newest');
    setPriceRange({ min: 0, max: 1000 });
  };

  // Reset visible count when filters change
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [searchQuery, selectedCategory, selectedType, sortBy, priceRange]);

  // Check if any filter is active
  const hasActiveFilters =
    searchQuery ||
    selectedCategory !== 'All' ||
    selectedType !== 'all' ||
    priceRange.min > 0 ||
    priceRange.max < 1000;

  return (
    <Layout
      title="NFT Gallery - Browse Digital & Physical Art"
      description="Explore thousands of unique NFTs and physical artworks from talented artists worldwide. Filter by category, price, and type. Buy art on Solana."
      keywords={['NFT gallery', 'digital art collection', 'buy art online', 'Solana NFT', 'crypto collectibles', 'art marketplace']}
    >
      {/* Page Header */}
      <section className="bg-gradient-purple py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            {searchQuery ? (
              <>
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
                  Search <span className="text-primary">Results</span>
                </h1>
                <p className="text-gray-light max-w-2xl mx-auto">
                  Showing results for: &ldquo;<span className="text-white">{searchQuery}</span>&rdquo;
                </p>
              </>
            ) : (
              <>
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
                  Explore <span className="text-primary">Gallery</span>
                </h1>
                <p className="text-gray-light max-w-2xl mx-auto">
                  Discover extraordinary NFTs and physical artwork from talented artists worldwide
                </p>
              </>
            )}
          </div>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto mt-8">
            <div className="relative">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray text-xl pointer-events-none" />
              <input
                type="text"
                placeholder="Search NFTs by name, artist, or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-dark pr-4 py-4 text-lg w-full"
                style={{ paddingLeft: '52px' }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray hover:text-white z-10"
                >
                  <FiX />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Results */}
      <section className="py-8 bg-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Filter Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
            {/* J44: Category Tabs - improved design */}
            <div className="flex flex-wrap gap-2 items-center">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-full font-medium text-sm transition-all border ${
                    selectedCategory === category
                      ? 'bg-primary text-white border-primary shadow-neon-pink'
                      : 'bg-dark-100 text-gray hover:text-white hover:border-primary/50 border-dark-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Right Side - Controls */}
            <div className="flex items-center gap-3">
              {/* Filter Toggle (Mobile) */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden flex items-center gap-2 px-4 py-2 bg-dark-100 rounded-lg text-gray hover:text-white"
              >
                <FiFilter />
                Filters
                {hasActiveFilters && (
                  <span className="w-2 h-2 bg-primary rounded-full" />
                )}
              </button>

              {/* Type Filter */}
              <div className="hidden lg:flex items-center gap-2 bg-dark-100 rounded-lg p-1">
                <button
                  onClick={() => setSelectedType('all')}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                    selectedType === 'all' ? 'bg-dark-200 text-white' : 'text-gray hover:text-white'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setSelectedType('digital')}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                    selectedType === 'digital' ? 'bg-primary text-white' : 'text-gray hover:text-white'
                  }`}
                >
                  Digital
                </button>
                <button
                  onClick={() => setSelectedType('physical')}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                    selectedType === 'physical' ? 'bg-accent-gold text-dark' : 'text-gray hover:text-white'
                  }`}
                >
                  Physical
                </button>
              </div>

              {/* Sort Dropdown */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="appearance-none bg-dark-100 border border-dark-200 rounded-lg px-4 py-2 pr-10 text-white text-sm focus:outline-none focus:border-primary cursor-pointer"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray pointer-events-none" />
              </div>

              {/* View Mode Toggle */}
              <div className="hidden sm:flex items-center gap-1 bg-dark-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-md transition-all ${
                    viewMode === 'grid' ? 'bg-dark-200 text-white' : 'text-gray hover:text-white'
                  }`}
                >
                  <FiGrid />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-md transition-all ${
                    viewMode === 'list' ? 'bg-dark-200 text-white' : 'text-gray hover:text-white'
                  }`}
                >
                  <FiList />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Filters Panel */}
          {showFilters && (
            <div className="lg:hidden bg-dark-100 rounded-xl p-6 mb-6 animate-fadeIn">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">Filters</h3>
                <button
                  onClick={() => setShowFilters(false)}
                  className="text-gray hover:text-white"
                >
                  <FiX />
                </button>
              </div>

              {/* Type Filter */}
              <div className="mb-4">
                <p className="text-sm text-gray mb-2">Type</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedType('all')}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                      selectedType === 'all' ? 'bg-dark-200 text-white' : 'bg-dark text-gray'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setSelectedType('digital')}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                      selectedType === 'digital' ? 'bg-primary text-white' : 'bg-dark text-gray'
                    }`}
                  >
                    Digital
                  </button>
                  <button
                    onClick={() => setSelectedType('physical')}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                      selectedType === 'physical' ? 'bg-accent-gold text-dark' : 'bg-dark text-gray'
                    }`}
                  >
                    Physical
                  </button>
                </div>
              </div>

              {/* Price Range */}
              <div className="mb-4">
                <p className="text-sm text-gray mb-2">Price Range (SOL)</p>
                <div className="flex gap-4">
                  <input
                    type="number"
                    placeholder="Min"
                    value={priceRange.min || ''}
                    onChange={(e) => setPriceRange({ ...priceRange, min: Number(e.target.value) })}
                    className="input-dark py-2 text-sm flex-1"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={priceRange.max || ''}
                    onChange={(e) => setPriceRange({ ...priceRange, max: Number(e.target.value) })}
                    className="input-dark py-2 text-sm flex-1"
                  />
                </div>
              </div>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <Button variant="outline" size="sm" fullWidth onClick={clearFilters}>
                  Clear All Filters
                </Button>
              )}
            </div>
          )}

          {/* Active Filters Tags */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 mb-6">
              <span className="text-sm text-gray">Active filters:</span>
              
              {searchQuery && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-dark-100 rounded-full text-sm">
                  Search: {searchQuery}
                  <button onClick={() => setSearchQuery('')} className="text-gray hover:text-white">
                    <FiX size={14} />
                  </button>
                </span>
              )}
              
              {selectedCategory !== 'All' && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm">
                  {selectedCategory}
                  <button onClick={() => setSelectedCategory('All')} className="hover:text-white">
                    <FiX size={14} />
                  </button>
                </span>
              )}
              
              {selectedType !== 'all' && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-secondary/20 text-secondary rounded-full text-sm">
                  {selectedType === 'digital' ? 'Digital' : 'Physical'}
                  <button onClick={() => setSelectedType('all')} className="hover:text-white">
                    <FiX size={14} />
                  </button>
                </span>
              )}

              <button
                onClick={clearFilters}
                className="text-sm text-primary hover:text-primary-light ml-2"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Results Count */}
          <div className="flex items-center justify-between mb-6">
            <p className="text-gray">
              Showing <span className="text-white font-semibold">{filteredNFTs.length}</span> results
            </p>
          </div>

          {/* NFT Grid */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-gray">Loading artworks...</p>
            </div>
          ) : filteredNFTs.length > 0 ? (
            <div className={`grid ${
              viewMode === 'grid'
                ? 'grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6'
                : 'grid-cols-1 gap-6'
            }`}>
              {filteredNFTs.slice(0, visibleCount).map((nft) => (
                <NFTCard key={nft.id} nft={nft} />
              ))}
            </div>
          ) : (
            /* No Results */
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="w-24 h-24 mb-6 bg-dark-100 rounded-full flex items-center justify-center">
                <FiSearch className="text-4xl text-gray" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">No results found</h3>
              <p className="text-gray mb-6 text-center">
                Try adjusting your search or filters to find what you&apos;re looking for
              </p>
              <Button variant="primary" onClick={clearFilters}>
                Clear Filters
              </Button>
            </div>
          )}

          {/* Load More Button - only show when there are more items to display */}
          {filteredNFTs.length > visibleCount && (
            <div className="text-center mt-12">
              <Button variant="outline" size="lg" onClick={() => setVisibleCount(prev => prev + ITEMS_PER_PAGE)}>
                Load More
              </Button>
              <p className="text-sm text-gray mt-2">
                Showing {Math.min(visibleCount, filteredNFTs.length)} of {filteredNFTs.length} items
              </p>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Gallery;

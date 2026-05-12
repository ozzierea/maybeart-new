// MaybeArt Type Definitions

export interface NFT {
  id: string;
  slug?: string;
  title: string;
  description: string;
  image: string;
  images?: string[];
  price: number;
  currency: string;
  artist: Artist;
  category: string;
  type: 'digital' | 'physical';
  isAuction: boolean;
  likes: number;
  createdAt: string;
}

export interface Artist {
  id: string;
  name: string;
  avatar: string;
  walletAddress: string;
  verified: boolean;
  totalSales: number;
}

export interface Auction {
  id: string;
  _id?: string;
  slug?: string;
  nft: NFT;
  seller?: any;
  startingPrice: number;
  currentBid: number;
  reservePrice: number;
  minBidIncrement: number;
  endTime: string;
  totalBids: number;
  bids: Bid[];
  status?: 'active' | 'completed' | 'ended' | 'cancelled';
  winner?: any;
  winningBid?: number;
  highestBidder?: any;
  completedAt?: string;
}

export interface Bid {
  id: string;
  bidder: string;
  amount: number;
  time: string;
}

export interface GrantApplicant {
  id: string;
  artist: Artist;
  projectTitle: string;
  description: string;
  amountRequested: number;
  votes: number;
  isWinner?: boolean;
}

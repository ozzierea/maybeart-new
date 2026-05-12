import { Metaplex, walletAdapterIdentity, irysStorage, toMetaplexFile } from '@metaplex-foundation/js';
import { Connection, PublicKey } from '@solana/web3.js';
import { WalletContextState } from '@solana/wallet-adapter-react';
import { connection, NETWORK, RPC_URL } from './solana';

const PINATA_JWT = process.env.NEXT_PUBLIC_PINATA_JWT || '';
const IPFS_GATEWAY = process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://gateway.pinata.cloud/ipfs/';

// Initialize Metaplex with wallet adapter
export const getMetaplex = (wallet: WalletContextState) => {
  const metaplex = Metaplex.make(connection)
    .use(walletAdapterIdentity(wallet))
    .use(
      irysStorage({
        address: NETWORK === 'devnet'
          ? 'https://devnet.irys.xyz'
          : 'https://node1.irys.xyz',
        providerUrl: RPC_URL,
        timeout: 60000,
      })
    );

  return metaplex;
};

// Upload image to Pinata IPFS (persistent storage - works in Phantom)
export const uploadImageToPinata = async (file: File): Promise<string> => {
  if (!PINATA_JWT) {
    throw new Error('Pinata JWT not configured. Set NEXT_PUBLIC_PINATA_JWT in .env.local');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('pinataMetadata', JSON.stringify({
    name: `maybeart-nft-${Date.now()}`,
  }));

  const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${PINATA_JWT}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Pinata image upload failed: ${err}`);
  }

  const data = await res.json();
  const ipfsUrl = `${IPFS_GATEWAY}${data.IpfsHash}`;
  console.log(`[MINT] Image uploaded to IPFS: ${ipfsUrl}`);
  return ipfsUrl;
};

// Upload audio file to Pinata IPFS
export const uploadAudioToPinata = async (file: File): Promise<string> => {
  if (!PINATA_JWT) {
    throw new Error('Pinata JWT not configured. Set NEXT_PUBLIC_PINATA_JWT in .env.local');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('pinataMetadata', JSON.stringify({
    name: `maybeart-audio-${Date.now()}`,
  }));

  const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${PINATA_JWT}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Pinata audio upload failed: ${err}`);
  }

  const data = await res.json();
  const ipfsUrl = `${IPFS_GATEWAY}${data.IpfsHash}`;
  console.log(`[MINT] Audio uploaded to IPFS: ${ipfsUrl}`);
  return ipfsUrl;
};

// Upload NFT metadata JSON to Pinata IPFS
export const uploadMetadataToPinata = async (metadata: {
  name: string;
  description: string;
  image: string;
  category: string;
  type: 'digital' | 'physical';
  attributes?: { trait_type: string; value: string }[];
  audioUri?: string;
  audioMimeType?: string;
  isMusic?: boolean;
  musicDetails?: { genre?: string; duration?: number; bpm?: number };
}): Promise<string> => {
  if (!PINATA_JWT) {
    throw new Error('Pinata JWT not configured. Set NEXT_PUBLIC_PINATA_JWT in .env.local');
  }

  // Build files array - always includes image, optionally includes audio
  const files: { uri: string; type: string }[] = [
    { uri: metadata.image, type: 'image/png' },
  ];
  if (metadata.audioUri) {
    files.push({ uri: metadata.audioUri, type: metadata.audioMimeType || 'audio/mpeg' });
  }

  // Build attributes
  const attributes = metadata.attributes || [
    { trait_type: 'Category', value: metadata.category },
    { trait_type: 'Type', value: metadata.type },
    { trait_type: 'Platform', value: 'MaybeArt' },
  ];
  if (metadata.isMusic) {
    attributes.push({ trait_type: 'Content Type', value: 'Music' });
    if (metadata.musicDetails?.genre) {
      attributes.push({ trait_type: 'Genre', value: metadata.musicDetails.genre });
    }
  }

  const metadataJson: Record<string, any> = {
    name: metadata.name,
    symbol: 'MBART',
    description: metadata.description,
    image: metadata.image,
    external_url: 'https://maybeart.app',
    properties: {
      category: metadata.isMusic ? 'audio' : metadata.category,
      artworkType: metadata.type,
      files,
    },
    attributes,
  };

  // Add animation_url for music NFTs (standard for audio/video NFTs)
  if (metadata.audioUri) {
    metadataJson.animation_url = metadata.audioUri;
  }

  const res = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${PINATA_JWT}`,
    },
    body: JSON.stringify({
      pinataContent: metadataJson,
      pinataMetadata: {
        name: `maybeart-metadata-${Date.now()}`,
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Pinata metadata upload failed: ${err}`);
  }

  const data = await res.json();
  const metadataUrl = `${IPFS_GATEWAY}${data.IpfsHash}`;
  console.log(`[MINT] Metadata uploaded to IPFS: ${metadataUrl}`);
  console.log(`[MINT] Metadata content:`, JSON.stringify(metadataJson, null, 2));
  return metadataUrl;
};

// Legacy: Upload image file to Metaplex storage (Irys/Arweave) - kept as fallback
export const uploadImage = async (
  metaplex: Metaplex,
  file: File
): Promise<string> => {
  const buffer = await file.arrayBuffer();
  const metaplexFile = toMetaplexFile(Buffer.from(buffer), file.name, {
    contentType: file.type,
  });

  const imageUri = await metaplex.storage().upload(metaplexFile);
  return imageUri;
};

// Legacy: Upload NFT metadata JSON to Metaplex storage - kept as fallback
export const uploadMetadata = async (
  metaplex: Metaplex,
  metadata: {
    name: string;
    description: string;
    image: string;
    category: string;
    type: 'digital' | 'physical';
    attributes?: { trait_type: string; value: string }[];
  }
): Promise<string> => {
  const { uri } = await metaplex.nfts().uploadMetadata({
    name: metadata.name,
    description: metadata.description,
    image: metadata.image,
    external_url: 'https://maybeart.io',
    properties: {
      category: metadata.category,
      artworkType: metadata.type,
      files: [
        {
          uri: metadata.image,
          type: 'image/png',
        },
      ],
    },
    attributes: metadata.attributes || [
      { trait_type: 'Category', value: metadata.category },
      { trait_type: 'Type', value: metadata.type },
    ],
  });

  return uri;
};

// Mint NFT on Solana using Metaplex
export const mintNFT = async (
  metaplex: Metaplex,
  params: {
    metadataUri: string;
    name: string;
    sellerFeeBasisPoints: number; // e.g., 500 = 5%
    creators?: { address: PublicKey; share: number }[];
  }
) => {
  const { nft } = await metaplex.nfts().create({
    uri: params.metadataUri,
    name: params.name,
    symbol: 'MBART',
    sellerFeeBasisPoints: params.sellerFeeBasisPoints,
    creators: params.creators,
  });

  return {
    mintAddress: nft.address.toBase58(),
    metadataAddress: nft.metadataAddress.toBase58(),
    tokenAddress: (nft as any).token?.address?.toBase58() || '',
    name: nft.name,
    uri: nft.uri,
  };
};

// Full mint flow: upload image to Pinata IPFS → (optionally upload audio) → upload metadata to Pinata IPFS → mint NFT on Solana
export const createAndMintNFT = async (
  wallet: WalletContextState,
  params: {
    imageFile: File;
    name: string;
    description: string;
    category: string;
    type: 'digital' | 'physical';
    royaltyPercent: number; // 0-15, will be converted to basis points
    audioFile?: File;
    isMusic?: boolean;
    musicDetails?: { genre?: string; duration?: number; bpm?: number };
  },
  onProgress?: (step: string, progress: number) => void
) => {
  const metaplex = getMetaplex(wallet);

  // Step 1: Upload image to Pinata IPFS (persistent, works in Phantom)
  onProgress?.('Uploading artwork to IPFS...', 15);
  console.log('[MINT] Step 1: Uploading image to Pinata IPFS...');
  const imageUri = await uploadImageToPinata(params.imageFile);

  // Step 1b: Upload audio to IPFS if this is a music NFT
  let audioUri: string | undefined;
  let audioMimeType: string | undefined;
  if (params.audioFile && params.isMusic) {
    onProgress?.('Uploading audio to IPFS...', 30);
    console.log('[MINT] Step 1b: Uploading audio to Pinata IPFS...');
    audioUri = await uploadAudioToPinata(params.audioFile);
    audioMimeType = params.audioFile.type || 'audio/mpeg';
  }

  // Step 2: Upload metadata to Pinata IPFS
  onProgress?.('Creating metadata on IPFS...', 50);
  console.log('[MINT] Step 2: Uploading metadata to Pinata IPFS...');
  const metadataUri = await uploadMetadataToPinata({
    name: params.name,
    description: params.description,
    image: imageUri,
    category: params.category,
    type: params.type,
    audioUri,
    audioMimeType,
    isMusic: params.isMusic,
    musicDetails: params.musicDetails,
  });

  // Step 3: Mint NFT on-chain with IPFS metadata URI
  onProgress?.('Minting NFT on Solana...', 75);
  console.log(`[MINT] Step 3: Minting NFT on Solana with metadata: ${metadataUri}`);
  const sellerFeeBasisPoints = Math.min(params.royaltyPercent * 100, 1500); // Max 15%
  const creators = wallet.publicKey
    ? [{ address: wallet.publicKey, share: 100 }]
    : undefined;

  const nftResult = await mintNFT(metaplex, {
    metadataUri,
    name: params.name,
    sellerFeeBasisPoints,
    creators,
  });

  console.log('[MINT] NFT minted successfully!');
  console.log(`[MINT] Mint Address: ${nftResult.mintAddress}`);
  console.log(`[MINT] Metadata URI: ${nftResult.uri}`);
  console.log(`[MINT] Image URI: ${imageUri}`);
  if (audioUri) console.log(`[MINT] Audio URI: ${audioUri}`);

  onProgress?.('NFT minted successfully!', 100);

  return {
    ...nftResult,
    imageUri,
    audioUri,
    metadataUri,
  };
};

// Fetch NFT details by mint address
export const fetchNFT = async (
  wallet: WalletContextState,
  mintAddress: string
) => {
  const metaplex = getMetaplex(wallet);
  const nft = await metaplex.nfts().findByMint({
    mintAddress: new PublicKey(mintAddress),
  });
  return nft;
};

// Fetch all NFTs owned by a wallet
export const fetchWalletNFTs = async (
  wallet: WalletContextState,
  ownerAddress?: string
) => {
  const metaplex = getMetaplex(wallet);
  const owner = ownerAddress
    ? new PublicKey(ownerAddress)
    : wallet.publicKey;

  if (!owner) throw new Error('No wallet connected');

  const nfts = await metaplex.nfts().findAllByOwner({ owner });
  return nfts;
};

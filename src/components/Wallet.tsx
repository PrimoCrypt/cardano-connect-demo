/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import * as Cardano from "@emurgo/cardano-serialization-lib-browser";

declare global {
  interface Window {
    cardano?: any;
  }
}

// Circular Spinner Component
const Spinner = ({ size = "w-4 h-4" }: { size?: string }) => (
  <div
    className={`animate-spin rounded-full border-2 border-white border-t-transparent ${size}`}
  ></div>
);

export default function Wallet() {
  const [api, setApi] = useState<any>(null);
  const [connected, setConnected] = useState(false);
  const [balance, setBalance] = useState<string | null>(null);
  const [cardanoLib, setCardanoLib] = useState<any>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isFetchingBalance, setIsFetchingBalance] = useState(false);
  const [nfts, setNfts] = useState<any[]>([]);
  const [isFetchingNfts, setIsFetchingNfts] = useState(false);
  const [userAddress, setUserAddress] = useState<string | null>(null);

  // Initialize Cardano library
  useEffect(() => {
    try {
      setCardanoLib(Cardano);
    } catch (error) {
      console.error("Failed to load Cardano library:", error);
    }
  }, []);

  const connectWallet = async () => {
    setIsConnecting(true);
    try {
      if (!window.cardano) {
        alert(
          "Nami wallet not found. Please install it from https://namiwallet.io"
        );
        return;
      }

      const nami = await window.cardano.lace.enable();
      setApi(nami);
      setConnected(true);
      
      // Get user's address for NFT fetching
      const addresses = await nami.getUsedAddresses();
      if (addresses && addresses.length > 0) {
        const address = addresses[0];
        setUserAddress(address);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to connect wallet!");
    } finally {
      setIsConnecting(false);
    }
  };

  const getBalance = async () => {
    if (!api) {
      alert("Wallet not connected!");
      return;
    }
    if (!cardanoLib) {
      alert("Cardano library not loaded yet!");
      return;
    }

    setIsFetchingBalance(true);
    console.log(await api.getBalance());
    try {
      const balanceHex = await api.getBalance();

      console.log("Raw balance hex:", balanceHex);

      // Convert hex string to Uint8Array (browser-compatible)
      const bytes = new Uint8Array(balanceHex.length / 2);
      for (let i = 0; i < balanceHex.length; i += 2) {
        bytes[i / 2] = parseInt(balanceHex.substr(i, 2), 16);
      }

      // Decode CBOR-encoded balance using Cardano serialization library
      const value = cardanoLib.Value.from_bytes(bytes);
      const lovelace = value.coin().to_str();
      const ada = Number(lovelace) / 1_000_000;

      console.log("Lovelace:", lovelace);
      console.log("ADA:", ada);

      setBalance(`${ada.toFixed(6)} ADA`);
    } catch (err) {
      console.error(err);
      alert("Failed to fetch balance!");
    } finally {
      setIsFetchingBalance(false);
    }
  };

  const fetchNFTs = async () => {
    if (!userAddress) {
      alert("User address not available!");
      return;
    }

    setIsFetchingNfts(true);
    try {
      // Get API key from environment variables
      const apiKey = import.meta.env.VITE_MAESTRO_API_KEY || 'YOUR_API_KEY';
      console.log(apiKey)
      if (apiKey === 'YOUR_API_KEY') {
        alert('Please set your Maestro API key in the environment variables (VITE_MAESTRO_API_KEY)');
        return;
      }
      
      const url = `https://preview.gomaestro-api.org/v1/policy/23f89c7bdb2c0274ba921e934a468e6a6cd524a56605b606ffb99107/assets?count=100`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'api-key': apiKey
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('NFT Data:', data);
      

      const nftAssets = data.data?.filter((asset: any) => 
        asset.asset_standards?.cip25_metadata
      ) || [];
      
      setNfts(nftAssets);
    } catch (err) {
      console.error('Error fetching NFTs:', err);
      alert("Failed to fetch NFTs! Please check your API key and try again.");
    } finally {
      setIsFetchingNfts(false);
    }
  };

  return (
    <div className="flex px-10 flex-col items-center gap-4 mt-10">
      <h1 className="text-2xl text-center font-bold">
        Cardano Testnet <br /> Wallet Demo
      </h1>

      {!cardanoLib ? (
        <p className="text-gray-600">Loading Cardano library...</p>
      ) : !connected ? (
        <button
          onClick={connectWallet}
          disabled={isConnecting}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isConnecting ? (
            <>
              <Spinner /> "Connecting..."
            </>
          ) : (
            "Connect Wallet"
          )}
        </button>
      ) : (
        <>
          <p className="text-green-500">Wallet connected successfully</p>
          <button
            onClick={getBalance}
            disabled={isFetchingBalance}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isFetchingBalance ? <><Spinner />"Fetching..."</> : "Get Balance"}
          </button>
        </>
      )}
      {balance && <p className="text-lg font-semibold">Balance: {balance}</p>}
      

      {connected && (
        <div className="w-full max-w-4xl mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">NFT Collection</h2>
            <button
              onClick={fetchNFTs}
              disabled={isFetchingNfts}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isFetchingNfts ? (
                <>
                  <Spinner />
                  "Loading NFTs..."
                </>
              ) : (
                "Load NFTs"
              )}
            </button>
          </div>
          
          {nfts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {nfts.map((nft, index) => (
                <div key={index} className="rounded-xl shadow-lg p-5 border-2 border-yellow-400 hover:border-yellow-300 transition-colors duration-300">
                  <div className="mb-4">
                    <img
                      src={nft.asset_standards.cip25_metadata.image?.replace('ipfs://', 'https://ipfs.io/ipfs/')}
                      alt={nft.asset_standards.cip25_metadata.name}
                      className="w-full h-48 object-cover rounded-lg border border-yellow-400"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x300/374151/ffffff?text=NFT+Image';
                      }}
                    />
                  </div>
                  
                  <div className="space-y-3">
                    <h3 className="font-bold text-lg text-white truncate" title={nft.asset_standards.cip25_metadata.name || 'Unnamed NFT'}>
                      {nft.asset_standards.cip25_metadata.name || 'Unnamed NFT'}
                    </h3>
                    
                    <p className="text-sm text-gray-300 line-clamp-3 leading-relaxed">
                      {nft.asset_standards.cip25_metadata.description || 'No description available'}
                    </p>
                    
                    <div className="space-y-2">
                      <div className=" rounded-lg p-3">
                        <div className="text-xs text-gray-300 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-yellow-400">Asset:</span>
                            <span className="truncate ml-2" title={nft.asset_name_ascii}>
                              {nft.asset_name_ascii}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-yellow-400">Supply:</span>
                            <span>{nft.total_supply}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className=" rounded-lg p-3">
                        <div className="text-xs">
                          <span className="font-semibold text-yellow-400 block mb-1">Fingerprint:</span>
                          <div className="text-gray-300 break-all font-mono text-xs leading-tight">
                            {nft.fingerprint}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {nft.asset_standards.cip25_metadata.website && (
                      <a
                        href={nft.asset_standards.cip25_metadata.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center w-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-semibold py-2 px-4 rounded-lg transition-colors duration-200 text-sm"
                      >
                        View Website
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : isFetchingNfts ? (
            <div className="text-center py-8">
              <Spinner size="w-8 h-8" />
              <p className="mt-2 text-gray-300">Loading your NFT collection...</p>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-300">
              <p>No NFTs found in your collection.</p>
              <p className="text-sm mt-1">Click "Load NFTs" to fetch your NFT collection.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

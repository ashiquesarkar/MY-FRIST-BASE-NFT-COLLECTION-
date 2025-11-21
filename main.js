// 1. YOUR Contract Address
const CONTRACT_ADDRESS = "0x6bb8de9489c12fb5524f0427110d18598ed9add7"; 

// 2. YOUR Metadata Link
const METADATA_URI = "https://violet-quiet-swordfish-510.mypinata.cloud/ipfs/bafkreif2g3pm3ot6i2sbb3mvlzjgbqt4c7zmeexat5bjqog2b6frx2imjm"; 

// 3. Base Mainnet Chain ID
const BASE_CHAIN_ID = '0x2105'; // 8453

// 4. ABI
const CONTRACT_ABI = [
	{ "inputs": [], "stateMutability": "nonpayable", "type": "constructor" },
	{ "inputs": [], "name": "MAX_SUPPLY", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" },
	{ "inputs": [], "name": "currentSupply", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" },
	{ "inputs": [ { "internalType": "string", "name": "uri", "type": "string" } ], "name": "publicMint", "outputs": [], "stateMutability": "nonpayable", "type": "function" }
];

let provider;
let signer;
let contract;

// --- PUBLIC DATA (Read-only before connect) ---
const PUBLIC_RPC_URL = 'https://mainnet.base.org';
const publicProvider = new ethers.providers.JsonRpcProvider(PUBLIC_RPC_URL);
const publicContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, publicProvider);

// --- 1. UPDATE SUPPLY ---
async function updateSupply() {
  try {
    const current = await publicContract.currentSupply();
    const max = await publicContract.MAX_SUPPLY();
    document.getElementById("supplyStatus").innerText = `${current.toString()} / ${max.toString()}`;
  } catch (err) {
    console.error("Supply Error:", err);
    document.getElementById("supplyStatus").innerText = "Error";
  }
}

// --- 2. FETCH LOGOS (CoinGecko API) ---
async function fetchMarketplaceLogos() {
    const okxImg = document.getElementById("okxLogo");
    
    try {
        // Fetch OKX data from CoinGecko Free API
        const response = await fetch("https://api.coingecko.com/api/v3/exchanges/okex");
        const data = await response.json();
        
        if (data && data.image) {
            okxImg.src = data.image;
            okxImg.style.display = "inline-block";
        }
    } catch (err) {
        console.error("Logo Fetch Error:", err);
        // Fallback Logo if API fails
        okxImg.src = "https://assets.coingecko.com/markets/images/96/small/okex.png"; 
        okxImg.style.display = "inline-block";
    }
}

// --- 3. SWITCH NETWORK ---
async function switchToBase() {
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: BASE_CHAIN_ID }], 
    });
  } catch (switchError) {
    if (switchError.code === 4902) {
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
              chainId: BASE_CHAIN_ID, 
              chainName: 'Base Mainnet',
              rpcUrls: ['https://mainnet.base.org'],
              nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
              blockExplorerUrls: ['https://basescan.org']
            }],
        });
      } catch (addError) { throw addError; }
    } else { throw switchError; }
  }
}

// --- 4. CONNECT WALLET ---
document.getElementById("connectWallet").onclick = async function() {
  if (typeof window.ethereum === "undefined") {
    document.getElementById("status").innerText = "Install MetaMask!";
    return;
  }
  
  try {
    provider = new ethers.providers.Web3Provider(window.ethereum, "any");
    await provider.send("eth_requestAccounts", []);
    await switchToBase(); 
    
    signer = provider.getSigner();
    contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    
    const address = await signer.getAddress();
    document.getElementById("status").innerText = "Connected: " + address.slice(0,6) + "...";
    
    // Toggle Buttons
    document.getElementById("connectWallet").style.display = 'none';
    document.getElementById("mintNFT").style.display = 'inline-block';
    document.getElementById("disconnectWallet").style.display = 'inline-block';
    document.getElementById("mintNFT").disabled = false;
    
    updateSupply();

  } catch (err) {
    console.error(err);
    document.getElementById("status").innerText = "Connection Failed.";
  }
};

// --- 5. DISCONNECT ---
document.getElementById("disconnectWallet").onclick = async function() {
  provider = null;
  signer = null;
  contract = null;
  
  document.getElementById("status").innerText = "Ready to mint";
  document.getElementById("connectWallet").style.display = 'inline-block';
  document.getElementById("mintNFT").style.display = 'none';
  document.getElementById("disconnectWallet").style.display = 'none';
};

// --- 6. MINT FUNCTION ---
document.getElementById("mintNFT").onclick = async function() {
  try {
    if (!contract) {
      document.getElementById("status").innerText = "Please connect wallet.";
      return;
    }
    
    // Network Check
    const network = await provider.getNetwork();
    if (network.chainId !== 8453) await switchToBase();

    document.getElementById("status").innerText = "Confirming in Wallet...";
    
    // Mint Call
    let tx = await contract.publicMint(METADATA_URI);
    
    document.getElementById("status").innerText = "Minting...";
    await tx.wait();
    
    document.getElementById("status").innerText = "Success! Minted.";
    updateSupply(); 
    
  } catch (err) {
    console.error(err);
    document.getElementById("status").innerText = "Error: " + (err.reason || err.message);
  }
};

// --- 7. INITIALIZE ---
window.onload = function() {
  updateSupply();
  fetchMarketplaceLogos();
};
# ⬡ ShelbyVault

> A decentralized storage web app built on [Shelby Protocol](https://shelby.xyz) × Aptos blockchain.

![ShelbyVault](https://img.shields.io/badge/Shelby-Protocol-63dcbe?style=flat-square)
![Aptos](https://img.shields.io/badge/Aptos-Blockchain-5b8fff?style=flat-square)
![Status](https://img.shields.io/badge/status-devnet-f0a500?style=flat-square)

---

## ✨ Features

- **⬡ Upload Files** — Drag & drop any file to store on the Shelby decentralized network (auto-chunked + erasure coded)
- **📁 My Files** — Browse and manage your stored files with their Blob IDs
- **⬇ Download** — Retrieve any file from the network using its Blob ID
- **💹 Trade** — Swap APT ↔ ShelbyUSD tokens to pay for storage
- **🔷 Wallet Connect** — Connect your Aptos wallet (Petra, Martian, etc.)

---

## 🚀 Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/shelby-vault.git
cd shelby-vault
```

### 2. Open the app

No build step required! Just open `index.html` in your browser:

```bash
open index.html
# or use a local server:
npx serve .
```

### 3. Connect your wallet

Install the [Petra Wallet](https://petra.app/) extension, or the app will run in **demo mode** automatically.

---

## 🔧 Integrating the Real Shelby SDK

This app is structured so you can easily swap in the real SDK. Look for comments like this in `app.js`:

```js
/**
 * Production SDK usage:
 * import { ShelbyClient } from "@shelby-protocol/sdk";
 * const client = new ShelbyClient({ rpcUrl: CONFIG.SHELBY_RPC, wallet: state.wallet });
 * const { blobId } = await client.upload(file);
 */
```

### Install the SDK

```bash
npm install @shelby-protocol/sdk @aptos-labs/wallet-adapter-core
```

### Fund your account (Devnet)

```bash
# Install Shelby CLI
npm install -g @shelby-protocol/cli

# Initialize
shelby init

# Fund with APT
aptos account fund-with-faucet --profile shelby-alice --amount 1000000000000000000

# Fund with ShelbyUSD
shelby faucet
```

---

## 📁 Project Structure

```
shelby-vault/
├── index.html    # Main UI
├── style.css     # Styles (Space Mono + Syne fonts, dark theme)
├── app.js        # All logic (wallet, upload, download, trade)
└── README.md
```

---

## 🌐 Network Info

| Network | RPC | Explorer |
|---------|-----|----------|
| Shelbynet (devnet) | `https://api.shelbynet.aptoslabs.com/v1` | [shelbynet explorer](https://explorer.shelby.xyz) |

---

## 📚 Resources

- [Shelby Docs](https://docs.shelby.xyz)
- [Shelby Protocol](https://shelby.xyz)
- [Aptos Developer Docs](https://aptos.dev)
- [Petra Wallet](https://petra.app)

---

## ⚠️ Disclaimer

This app is for **devnet / educational use only**. Not for production. Always verify SDK versions and contract addresses from the [official Shelby docs](https://docs.shelby.xyz).

---

## 📄 License

MIT

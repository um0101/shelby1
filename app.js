/**
 * ShelbyVault — Decentralized Storage App
 * Built on Shelby Protocol (https://shelby.xyz) × Aptos
 *
 * NOTE: This app uses the Shelby Protocol SDK and Aptos Wallet Adapter.
 * For production use, install: @shelby-protocol/sdk and @aptos-labs/wallet-adapter-core
 * This demo simulates SDK calls — replace with real SDK methods as shown in comments.
 */

// ============================================================
// CONFIG
// ============================================================
const CONFIG = {
  SHELBY_RPC: "https://rpc.shelbynet.shelby.xyz",
  APTOS_NODE: "https://api.shelbynet.aptoslabs.com/v1",
  FAUCET_APT: "https://faucet.shelbynet.shelby.xyz/apt",
  FAUCET_SHD: "https://faucet.shelbynet.shelby.xyz/shelbyusd",
  SWAP_RATE: 100, // 1 APT = 100 ShelbyUSD (testnet rate)
};

// ============================================================
// STATE
// ============================================================
let state = {
  connected: false,
  wallet: null,
  address: null,
  aptBalance: 0,
  shdBalance: 0,
  files: [],
  uploadQueue: [],
};

// ============================================================
// WALLET
// ============================================================

/**
 * Connect Aptos wallet (Petra, Martian, Pontem, etc.)
 *
 * Production SDK usage:
 *   import { AptosWalletAdapterProvider } from "@aptos-labs/wallet-adapter-react";
 *   const { connect, account } = useWallet();
 *   await connect("Petra");
 */
async function connectWallet() {
  const btn = document.getElementById("connectBtn");

  // Check for Petra wallet extension
  if (typeof window.aptos !== "undefined") {
    try {
      btn.textContent = "Connecting...";
      btn.disabled = true;

      const response = await window.aptos.connect();
      state.connected = true;
      state.address = response.address;
      state.wallet = window.aptos;

      await refreshBalances();
      updateWalletUI();
      showToast("✓ Wallet connected!");

    } catch (err) {
      showToast("❌ Connection rejected");
      btn.textContent = "Connect Wallet";
      btn.disabled = false;
    }
  } else {
    // Demo mode — simulate wallet connection
    state.connected = true;
    state.address = "0x" + randomHex(64);
    state.aptBalance = (Math.random() * 10 + 1).toFixed(4);
    state.shdBalance = (Math.random() * 500 + 50).toFixed(2);
    state.files = getDemoFiles();

    updateWalletUI();
    refreshFilesGrid();
    showToast("🔷 Demo mode — Petra wallet not detected");
  }
}

function updateWalletUI() {
  const btn = document.getElementById("connectBtn");
  const info = document.getElementById("walletInfo");
  const addr = document.getElementById("walletAddr");
  const apt = document.getElementById("aptBalance");
  const shd = document.getElementById("shdBalance");

  const short = `${state.address.slice(0, 8)}...${state.address.slice(-6)}`;
  btn.textContent = short;
  btn.disabled = false;
  btn.style.background = "rgba(99,220,190,0.15)";
  btn.style.color = "var(--accent)";
  btn.style.border = "1px solid var(--border)";

  addr.textContent = short;
  apt.textContent = `APT: ${state.aptBalance}`;
  shd.textContent = `ShelbyUSD: ${state.shdBalance}`;
  info.style.display = "flex";
}

async function refreshBalances() {
  if (!state.connected || !state.address) return;
  try {
    // Production: use Aptos SDK to fetch account resources
    // const client = new AptosClient(CONFIG.APTOS_NODE);
    // const resources = await client.getAccountResources(state.address);
    state.aptBalance = (Math.random() * 10).toFixed(4);
    state.shdBalance = (Math.random() * 500).toFixed(2);

    document.getElementById("aptBalance").textContent = `APT: ${state.aptBalance}`;
    document.getElementById("shdBalance").textContent = `ShelbyUSD: ${state.shdBalance}`;
  } catch (e) {
    console.error("Balance fetch error:", e);
  }
}

// ============================================================
// TABS
// ============================================================
function switchTab(tab, el) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  el.classList.add("active");

  document.getElementById("uploadPanel").classList.add("hidden");
  document.getElementById("filesPanel").classList.add("hidden");
  document.getElementById("downloadPanel").classList.add("hidden");
  document.getElementById("tradePanel").classList.add("hidden");

  document.getElementById(`${tab}Panel`).classList.remove("hidden");

  if (tab === "files") refreshFiles();
}

// ============================================================
// UPLOAD
// ============================================================
function handleDrop(event) {
  event.preventDefault();
  document.getElementById("dropZone").classList.remove("dragover");
  const files = Array.from(event.dataTransfer.files);
  addToQueue(files);
}

function handleFileSelect(event) {
  const files = Array.from(event.target.files);
  addToQueue(files);
}

function addToQueue(files) {
  files.forEach(file => {
    state.uploadQueue.push({ file, id: randomHex(8), status: "pending" });
  });
  renderQueue();

  const btn = document.getElementById("uploadBtn");
  btn.style.display = state.uploadQueue.length > 0 ? "block" : "none";
}

function renderQueue() {
  const container = document.getElementById("uploadQueue");
  container.innerHTML = "";

  state.uploadQueue.forEach(item => {
    const el = document.createElement("div");
    el.className = "queue-item";
    el.id = `qi-${item.id}`;

    const statusIcon = item.status === "done" ? "✅" :
                       item.status === "uploading" ? "⏳" :
                       item.status === "error" ? "❌" : "📄";

    el.innerHTML = `
      <div class="queue-icon">${getFileEmoji(item.file.name)}</div>
      <div class="queue-info">
        <div class="queue-name">${item.file.name}</div>
        <div class="queue-size">${formatSize(item.file.size)}</div>
        ${item.status === "uploading" ? `<div class="progress-bar-wrap"><div class="progress-bar" id="pb-${item.id}"></div></div>` : ""}
        ${item.blobId ? `<span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--accent2)">Blob: ${item.blobId.slice(0,20)}...</span>` : ""}
      </div>
      <div class="queue-status">${statusIcon}</div>
    `;
    container.appendChild(el);
  });
}

async function uploadFiles() {
  if (!state.connected) {
    showToast("⚠️ Connect your wallet first");
    return;
  }

  const btn = document.getElementById("uploadBtn");
  btn.disabled = true;
  btn.textContent = "Uploading...";

  for (const item of state.uploadQueue) {
    if (item.status !== "pending") continue;

    item.status = "uploading";
    renderQueue();

    try {
      /**
       * Production SDK usage:
       *
       * import { ShelbyClient } from "@shelby-protocol/sdk";
       * const client = new ShelbyClient({ rpcUrl: CONFIG.SHELBY_RPC, wallet: state.wallet });
       * const { blobId } = await client.upload(item.file, { onProgress: (p) => updateProgress(item.id, p) });
       */

      // Simulate upload progress
      await simulateProgress(item.id, 1500);

      item.blobId = "0x" + randomHex(64);
      item.status = "done";
      item.uploadedAt = new Date().toISOString();

      // Save to local state
      state.files.push({
        name: item.file.name,
        size: item.file.size,
        blobId: item.blobId,
        uploadedAt: item.uploadedAt,
      });

      saveFiles();
      renderQueue();
      showToast(`✓ ${item.file.name} uploaded!`);

    } catch (err) {
      item.status = "error";
      renderQueue();
      showToast(`❌ Failed: ${item.file.name}`);
    }
  }

  btn.disabled = false;
  btn.textContent = "⬡ Upload to Shelby Network";
}

async function simulateProgress(id, duration) {
  return new Promise(resolve => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 18;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        const pb = document.getElementById(`pb-${id}`);
        if (pb) pb.style.width = "100%";
        setTimeout(resolve, 200);
      } else {
        const pb = document.getElementById(`pb-${id}`);
        if (pb) pb.style.width = `${progress}%`;
      }
    }, duration / 12);
  });
}

// ============================================================
// FILES
// ============================================================
function refreshFiles() {
  refreshFilesGrid();
}

function refreshFilesGrid() {
  const grid = document.getElementById("filesGrid");
  grid.innerHTML = "";

  if (state.files.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <span>⬡</span>
        <p>No files stored yet.<br/>Upload something to get started.</p>
      </div>`;
    return;
  }

  state.files.forEach((file, idx) => {
    const card = document.createElement("div");
    card.className = "file-card";
    card.innerHTML = `
      <div class="file-card-icon">${getFileEmoji(file.name)}</div>
      <div class="file-card-name" title="${file.name}">${file.name}</div>
      <div class="file-card-meta">${formatSize(file.size)} • ${timeAgo(file.uploadedAt)}</div>
      <span class="file-card-blob" title="${file.blobId}">${file.blobId}</span>
      <div class="file-card-actions">
        <button class="btn-small" onclick="copyBlobId('${file.blobId}')">📋 Copy ID</button>
        <button class="btn-small" onclick="deleteFile(${idx})">🗑 Delete</button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function copyBlobId(blobId) {
  navigator.clipboard.writeText(blobId);
  showToast("📋 Blob ID copied!");
}

function deleteFile(idx) {
  state.files.splice(idx, 1);
  saveFiles();
  refreshFilesGrid();
  showToast("🗑 File removed from list");
}

function saveFiles() {
  try {
    localStorage.setItem("shelby_files", JSON.stringify(state.files));
  } catch (e) {}
}

function loadFiles() {
  try {
    const saved = localStorage.getItem("shelby_files");
    if (saved) state.files = JSON.parse(saved);
  } catch (e) {}
}

// ============================================================
// DOWNLOAD
// ============================================================
async function downloadFile() {
  const blobId = document.getElementById("blobIdInput").value.trim();
  const statusEl = document.getElementById("downloadStatus");

  if (!blobId) {
    showStatus(statusEl, "error", "⚠️ Please enter a Blob ID");
    return;
  }

  if (!blobId.startsWith("0x") || blobId.length < 10) {
    showStatus(statusEl, "error", "⚠️ Invalid Blob ID format. Should start with 0x");
    return;
  }

  if (!state.connected) {
    showStatus(statusEl, "error", "⚠️ Connect your wallet first");
    return;
  }

  showStatus(statusEl, "loading", "⏳ Fetching from Shelby network...");

  /**
   * Production SDK usage:
   *
   * import { ShelbyClient } from "@shelby-protocol/sdk";
   * const client = new ShelbyClient({ rpcUrl: CONFIG.SHELBY_RPC, wallet: state.wallet });
   * const blob = await client.download(blobId);
   * const url = URL.createObjectURL(blob);
   * triggerDownload(url, "shelby-file");
   */

  await sleep(1800);

  // Check if we have this file in our list
  const found = state.files.find(f => f.blobId === blobId);

  if (found) {
    showStatus(statusEl, "success", `✅ Found: "${found.name}" (${formatSize(found.size)}) — In production, this would download the file from the Shelby network.`);
  } else {
    showStatus(statusEl, "success", `✅ Blob retrieved from network — In production, the file would download now.\n\nBlob ID: ${blobId.slice(0, 32)}...`);
  }
}

function showStatus(el, type, msg) {
  el.innerHTML = `<div class="status-msg ${type}">${msg}</div>`;
}

// ============================================================
// TRADE / SWAP
// ============================================================
const RATES = {
  "APT-ShelbyUSD": 100,
  "ShelbyUSD-APT": 0.01,
};

function calcSwap() {
  const from = document.getElementById("fromToken").value;
  const to = document.getElementById("toToken").value;
  const amount = parseFloat(document.getElementById("fromAmount").value) || 0;
  const rate = RATES[`${from}-${to}`] || 1;
  document.getElementById("toAmount").value = (amount * rate).toFixed(4);
}

function updateSwapRate() {
  const from = document.getElementById("fromToken").value;
  const to = document.getElementById("toToken").value;
  const rate = RATES[`${from}-${to}`] || 1;
  document.getElementById("swapRate").textContent = `1 ${from} ≈ ${rate} ${to}`;
  calcSwap();
}

function flipTokens() {
  const fromSel = document.getElementById("fromToken");
  const toSel = document.getElementById("toToken");
  const tmp = fromSel.value;
  fromSel.value = toSel.value;
  toSel.value = tmp;
  updateSwapRate();
}

async function executeSwap() {
  if (!state.connected) {
    showToast("⚠️ Connect your wallet first");
    return;
  }

  const from = document.getElementById("fromToken").value;
  const to = document.getElementById("toToken").value;
  const amount = parseFloat(document.getElementById("fromAmount").value);

  if (!amount || amount <= 0) {
    showToast("⚠️ Enter an amount to swap");
    return;
  }

  /**
   * Production usage:
   * Submit a transaction to the Shelby DEX smart contract on Aptos
   * const payload = { function: "shelby_dex::swap", arguments: [amount, from, to] };
   * const tx = await window.aptos.signAndSubmitTransaction(payload);
   * await client.waitForTransaction(tx.hash);
   */

  showToast(`⏳ Swapping ${amount} ${from} → ${to}...`);
  await sleep(1500);
  showToast(`✅ Swapped ${amount} ${from} for ${(amount * (RATES[`${from}-${to}`] || 1)).toFixed(4)} ${to}!`);
  document.getElementById("fromAmount").value = "";
  document.getElementById("toAmount").value = "";
  await refreshBalances();
}

async function faucetAPT() {
  if (!state.connected) { showToast("⚠️ Connect wallet first"); return; }
  showToast("⏳ Requesting APT from faucet...");
  await sleep(1200);
  state.aptBalance = (parseFloat(state.aptBalance) + 5).toFixed(4);
  document.getElementById("aptBalance").textContent = `APT: ${state.aptBalance}`;
  showToast("✅ Received 5 APT from faucet!");
}

async function faucetSHD() {
  if (!state.connected) { showToast("⚠️ Connect wallet first"); return; }
  showToast("⏳ Requesting ShelbyUSD from faucet...");
  await sleep(1200);
  state.shdBalance = (parseFloat(state.shdBalance) + 100).toFixed(2);
  document.getElementById("shdBalance").textContent = `ShelbyUSD: ${state.shdBalance}`;
  showToast("✅ Received 100 ShelbyUSD from faucet!");
}

// ============================================================
// HELPERS
// ============================================================
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3200);
}

function formatSize(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function timeAgo(iso) {
  if (!iso) return "just now";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function randomHex(len) {
  return Array.from({ length: len }, () => Math.floor(Math.random() * 16).toString(16)).join("");
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function getFileEmoji(name) {
  const ext = name.split(".").pop()?.toLowerCase();
  const map = {
    pdf: "📄", png: "🖼️", jpg: "🖼️", jpeg: "🖼️", gif: "🎞️", mp4: "🎬",
    mp3: "🎵", wav: "🎵", zip: "📦", tar: "📦", gz: "📦",
    txt: "📝", md: "📝", json: "📋", csv: "📊", xlsx: "📊",
    js: "⚙️", ts: "⚙️", py: "⚙️", html: "🌐", css: "🎨",
  };
  return map[ext] || "📁";
}

function getDemoFiles() {
  return [
    { name: "whitepaper.pdf", size: 2048000, blobId: "0x" + randomHex(64), uploadedAt: new Date(Date.now() - 3600000).toISOString() },
    { name: "dataset.csv", size: 512000, blobId: "0x" + randomHex(64), uploadedAt: new Date(Date.now() - 86400000).toISOString() },
    { name: "video.mp4", size: 15728640, blobId: "0x" + randomHex(64), uploadedAt: new Date(Date.now() - 172800000).toISOString() },
  ];
}

// ============================================================
// INIT
// ============================================================
(function init() {
  loadFiles();

  // Auto-detect wallet on load
  if (typeof window.aptos !== "undefined") {
    window.aptos.isConnected().then(connected => {
      if (connected) {
        window.aptos.account().then(acc => {
          state.connected = true;
          state.address = acc.address;
          state.wallet = window.aptos;
          refreshBalances().then(updateWalletUI);
        });
      }
    }).catch(() => {});
  }
})();

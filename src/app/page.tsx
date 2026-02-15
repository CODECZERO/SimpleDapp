"use client";

import { useState, useEffect } from "react";
import {
  isConnected,
  getAddress,
  requestAccess,
  signTransaction as signWithFreighter,
} from "@stellar/freighter-api";
import {
  Wallet,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LogOut,
  ExternalLink,
  History,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
} from "lucide-react";
import * as StellarSdk from "@stellar/stellar-sdk";
import { isValidAddress, getXLMBalance, sendPayment, getTransactionHistory } from "@/lib/stellar";
import { connectMetaMask, signWithMetaMask } from "@/lib/metamask";

type WalletType = "freighter" | "metamask" | null;

interface TransactionHistoryItem {
  id: string;
  type: string;
  amount: string;
  asset: string;
  from: string;
  to: string;
  createdAt: string;
  transactionHash: string;
  successful: boolean;
}

export default function Home() {
  const [walletType, setWalletType] = useState<WalletType>(null);
  const [address, setAddress] = useState<string>("");
  const [balance, setBalance] = useState<string>("0");
  const [isConnecting, setIsConnecting] = useState<WalletType>(null);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [history, setHistory] = useState<TransactionHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Check if already connected on mount
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const freighter = await isConnected();
        if (freighter && (typeof freighter === "boolean" ? freighter : freighter.isConnected)) {
          // getAddress only works if already approved
          const addrResponse = await getAddress();
          if (addrResponse && !addrResponse.error && addrResponse.address) {
            setAddress(addrResponse.address);
            setWalletType("freighter");
            updateBalance(addrResponse.address);
            fetchHistory(addrResponse.address);
          }
        }
      } catch (e) {
        console.warn("Auto-connect check failed:", e);
      }
    };
    checkConnection();
  }, []);

  const updateBalance = async (addr: string) => {
    const bal = await getXLMBalance(addr);
    setBalance(bal);
  };

  const fetchHistory = async (addr: string) => {
    setIsLoadingHistory(true);
    const data = await getTransactionHistory(addr);
    setHistory(data);
    setIsLoadingHistory(false);
  };

  const handleConnectFreighter = async () => {
    setIsConnecting("freighter");
    setStatus(null);
    try {
      // First check if extension exists
      const connection = await isConnected();
      if (!connection) {
        throw new Error("Freighter extension not detected. Please install it.");
      }

      // Directly request access - this is the source of truth for connection
      const addrResponse = await requestAccess();

      if (addrResponse.error) {
        // If the error message is about not being connected, clarify it
        if (addrResponse.error.includes("not currently connected")) {
          throw new Error("Connection request was denied or timed out. Please try again.");
        }
        throw new Error(addrResponse.error);
      }

      if (addrResponse.address) {
        setAddress(addrResponse.address);
        setWalletType("freighter");
        updateBalance(addrResponse.address);
        fetchHistory(addrResponse.address);
      }
    } catch (error: any) {
      console.error("Freighter Connection Error:", error);
      setStatus({ type: "error", message: error.message || "Failed to connect Freighter" });
    } finally {
      setIsConnecting(null);
    }
  };

  const handleConnectMetaMask = async () => {
    setIsConnecting("metamask");
    setStatus(null);
    try {
      const addr = await connectMetaMask();
      if (addr) {
        setAddress(addr);
        setWalletType("metamask");
        updateBalance(addr);
        fetchHistory(addr);
      }
    } catch (error: any) {
      setStatus({ type: "error", message: error.message || "Failed to connect MetaMask" });
    } finally {
      setIsConnecting(null);
    }
  };

  const disconnectWallet = () => {
    setAddress("");
    setWalletType(null);
    setBalance("0");
    setStatus(null);
    setHistory([]);
  };

  const handleSendPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    if (!address || !walletType) {
      setStatus({ type: "error", message: "Please connect your wallet first" });
      return;
    }

    if (!isValidAddress(recipient)) {
      setStatus({ type: "error", message: "Invalid recipient address" });
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setStatus({ type: "error", message: "Please enter a valid amount" });
      return;
    }

    setIsLoading(true);
    try {
      const signTx = async (xdr: string) => {
        if (walletType === "freighter") {
          const result = await signWithFreighter(xdr, {
            networkPassphrase: StellarSdk.Networks.TESTNET,
          });
          if (result.error) throw new Error(result.error);
          return result.signedTxXdr;
        } else {
          const result = await signWithMetaMask(xdr);
          return result.signedTxXdr;
        }
      };

      const result = await sendPayment(address, recipient, amount, signTx);
      if (result.success) {
        setStatus({
          type: "success",
          message: `XLM sent successfully! View on explorer.`,
        });
        setAmount("");
        setRecipient("");
        updateBalance(address);
        // Refresh history after a short delay for Horizon to index
        setTimeout(() => fetchHistory(address), 2000);
      }
    } catch (error: any) {
      setStatus({ type: "error", message: error.message || "Transaction failed" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] p-4 md:p-8 flex flex-col items-center">
      <div className="max-w-2xl w-full">
        <div className="mb-12 text-center">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Simple Payment dApp</h1>
          <p className="text-slate-500">Send XLM instantly on Stellar Testnet</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="space-y-6">
            {/* Wallet Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                  <Wallet size={16} />
                  <span>
                    Wallet{" "}
                    {walletType && `(${walletType.charAt(0).toUpperCase() + walletType.slice(1)})`}
                  </span>
                </div>
                {address && (
                  <button
                    onClick={disconnectWallet}
                    className="text-xs text-slate-400 hover:text-red-500 flex items-center gap-1 transition-colors"
                  >
                    <LogOut size={12} /> Disconnect
                  </button>
                )}
              </div>

              {!address ? (
                <div className="space-y-3">
                  <button
                    onClick={handleConnectFreighter}
                    disabled={!!isConnecting}
                    className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {isConnecting === "freighter" ? (
                      <Loader2 className="animate-spin" size={20} />
                    ) : (
                      <Wallet size={20} />
                    )}
                    {isConnecting === "freighter" ? "Connecting..." : "Connect Freighter Wallet"}
                  </button>
                  <button
                    onClick={handleConnectMetaMask}
                    disabled={!!isConnecting}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {isConnecting === "metamask" ? (
                      <Loader2 className="animate-spin" size={20} />
                    ) : (
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/3/36/MetaMask_Fox.svg"
                        alt="MetaMask"
                        className="w-5 h-5"
                      />
                    )}
                    {isConnecting === "metamask" ? "Connecting Snap..." : "Connect MetaMask Snap"}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">
                      Your Address
                    </p>
                    <p className="text-sm font-mono bg-slate-50 p-3 rounded-lg break-all border border-slate-100">
                      {address}
                    </p>
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">
                        Balance
                      </p>
                      <p className="text-2xl font-bold">
                        {parseFloat(balance).toLocaleString()}{" "}
                        <span className="text-sm font-normal text-slate-400">XLM</span>
                      </p>
                    </div>
                    <span className="text-xs bg-green-50 text-green-700 px-2.5 py-1 rounded-full font-medium mb-1">
                      Testnet
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Payment Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-500 mb-6">
                <Send size={16} />
                <span>Send Payment</span>
              </div>

              <form onSubmit={handleSendPayment} className="space-y-5">
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-2">
                    Recipient Address
                  </label>
                  <input
                    type="text"
                    placeholder="G..."
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F172A]/5 focus:border-[#0F172A] transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-2">
                    Amount (XLM)
                  </label>
                  <input
                    type="number"
                    step="0.0000001"
                    placeholder="0.0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F172A]/5 focus:border-[#0F172A] transition-all"
                    required
                  />
                </div>

                {status && (
                  <div
                    className={`p-4 rounded-xl flex items-start gap-3 border ${status.type === "success" ? "bg-green-50 text-green-800 border-green-100" : "bg-red-50 text-red-800 border-red-100"}`}
                  >
                    {status.type === "success" ? (
                      <CheckCircle2 className="shrink-0 mt-0.5" size={18} />
                    ) : (
                      <AlertCircle className="shrink-0 mt-0.5" size={18} />
                    )}
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm leading-relaxed mb-2">{status.message}</p>
                      {status.type === "success" && (
                        <a
                          href={`https://stellar.expert/explorer/testnet/address/${address}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline decoration-green-800/30 select-none"
                        >
                          View Wallet Activity <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading || !address}
                  className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold py-4 px-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-slate-200"
                >
                  {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                  {isLoading ? "Processing..." : "Submit Transaction"}
                </button>
              </form>
            </div>
          </div>

          {/* History Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 h-full flex flex-col min-h-[400px]">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                <History size={16} />
                <span>Recent Activity</span>
              </div>
              {address && (
                <button
                  onClick={() => fetchHistory(address)}
                  className="text-xs text-[#0F172A] font-semibold hover:underline flex items-center gap-1"
                >
                  Refresh
                </button>
              )}
            </div>

            {!address ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50">
                <Clock className="text-slate-200 mb-3" size={32} />
                <p className="text-sm text-slate-400 font-medium tracking-tight">
                  Connect your wallet to see recent transactions
                </p>
              </div>
            ) : isLoadingHistory ? (
              <div className="flex-1 flex items-center justify-center">
                <Loader2 className="animate-spin text-slate-200" size={32} />
              </div>
            ) : history.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50">
                <History className="text-slate-200 mb-3" size={32} />
                <p className="text-sm text-slate-400 font-medium tracking-tight">
                  No recent activity found
                </p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto pr-1">
                {history.map((tx) => (
                  <a
                    key={tx.id}
                    href={`https://stellar.expert/explorer/testnet/tx/${tx.transactionHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.from === address ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"}`}
                      >
                        {tx.from === address ? (
                          <ArrowUpRight size={14} />
                        ) : (
                          <ArrowDownLeft size={14} />
                        )}
                      </div>
                      <div className="overflow-hidden max-w-[120px]">
                        <p className="text-xs font-bold text-slate-900 truncate uppercase tracking-tight">
                          {tx.from === address ? "Sent" : "Received"}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono truncate">
                          {tx.from === address ? tx.to : tx.from}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-xs font-bold ${tx.from === address ? "text-red-900" : "text-green-900"}`}
                      >
                        {tx.from === address ? "-" : "+"}
                        {parseFloat(tx.amount).toLocaleString()} {tx.asset}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            )}
            {history.length > 0 && (
              <p className="mt-6 text-[10px] text-center text-slate-400">
                Showing last {history.length} operations. <br />
                Click an item to view details on Stellar Expert.
              </p>
            )}
          </div>
        </div>

        <p className="mt-12 text-center text-xs text-slate-400">
          Stellar Snap required for MetaMask. Ensure your wallet is set to{" "}
          <span className="text-slate-600 font-semibold">Testnet</span>.
        </p>
      </div>
    </main>
  );
}

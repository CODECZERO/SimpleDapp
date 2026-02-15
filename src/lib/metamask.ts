const SNAP_ID = "npm:stellar-snap";

/**
 * Connects to the Stellar MetaMask Snap.
 * Requests installation if not present.
 */
export async function connectMetaMask() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("MetaMask not found");
  }

  // Request the snap
  await window.ethereum.request({
    method: "wallet_requestSnaps",
    params: {
      [SNAP_ID]: {},
    },
  });

  // Get the address (public key)
  const result = await window.ethereum.request({
    method: "wallet_invokeSnap",
    params: {
      snapId: SNAP_ID,
      request: {
        method: "getAddress",
      },
    },
  });

  return result as string;
}

/**
 * Signs a transaction XDR using the Stellar MetaMask Snap.
 */
export async function signWithMetaMask(xdr: string) {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("MetaMask not found");
  }

  const result = await window.ethereum.request({
    method: "wallet_invokeSnap",
    params: {
      snapId: SNAP_ID,
      request: {
        method: "signTransaction",
        params: {
          xdr,
          network: "testnet",
        },
      },
    },
  });

  return result as { signedTxXdr: string };
}

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: any }) => Promise<any>;
    };
  }
}

import * as StellarSdk from "@stellar/stellar-sdk";
import { signTransaction } from "@stellar/freighter-api";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const server = new StellarSdk.Horizon.Server(HORIZON_URL);

/**
 * Validates a Stellar public key (address)
 */
export function isValidAddress(address: string): boolean {
  return StellarSdk.StrKey.isValidEd25519PublicKey(address);
}

/**
 * Fetches the XLM balance for a given public key
 */
export async function getXLMBalance(publicKey: string): Promise<string> {
  try {
    const account = await server.loadAccount(publicKey);
    const balance = account.balances.find((b) => b.asset_type === "native");
    return balance ? balance.balance : "0";
  } catch (error) {
    console.error("Error fetching balance:", error);
    return "0";
  }
}

/**
 * Sends a payment transaction using a provided signer function
 */
export async function sendPayment(
  senderPublicKey: string,
  destination: string,
  amount: string,
  signTx: (xdr: string) => Promise<string>
) {
  try {
    console.log("Preparing payment:", { senderPublicKey, destination, amount });

    // 1. Load sender account
    const account = await server.loadAccount(senderPublicKey);

    // 2. Format amount to 7 decimal places (Stellar requirement)
    const formattedAmount = parseFloat(amount).toFixed(7);

    // 3. Build the transaction
    const transaction = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: StellarSdk.Networks.TESTNET,
    })
      .addOperation(
        StellarSdk.Operation.payment({
          destination,
          asset: StellarSdk.Asset.native(),
          amount: formattedAmount,
        })
      )
      .setTimeout(StellarSdk.TimeoutInfinite)
      .build();

    // 4. Get XDR
    const xdr = transaction.toXDR();

    // 5. Sign the transaction
    const signedXdr = await signTx(xdr);

    // 6. Submit to Stellar
    const transactionRecord = StellarSdk.TransactionBuilder.fromXDR(
      signedXdr,
      StellarSdk.Networks.TESTNET
    );

    console.log("Submitting transaction...");
    const result = await server.submitTransaction(transactionRecord);
    console.log("Transaction submitted successfully:", result.hash);

    return {
      success: true,
      hash: result.hash,
    };
  } catch (error: any) {
    console.error("Detailed Payment Error:", error);

    // Extract Horizon error details if available
    if (error.response && error.response.data) {
      const data = error.response.data;
      console.error("Horizon error details:", JSON.stringify(data, null, 2));
      if (data.extras && data.extras.result_codes) {
        const codes = data.extras.result_codes;
        const errorMessage = codes.operations ? codes.operations[0] : codes.transaction;
        throw new Error(`Stellar Horizon Error: ${errorMessage}`);
      }
    }

    throw new Error(error.message || "Transaction failed");
  }
}

/**
 * Fetches the transaction history for a given public key
 */
export async function getTransactionHistory(publicKey: string) {
  try {
    const response = await server.operations().forAccount(publicKey).order("desc").limit(10).call();

    return response.records.map((op: any) => ({
      id: op.id,
      type: op.type,
      amount: op.amount,
      asset: op.asset_type === "native" ? "XLM" : op.asset_code,
      from: op.from,
      to: op.to,
      createdAt: op.created_at,
      transactionHash: op.transaction_hash,
      successful: op.transaction_successful,
    }));
  } catch (error) {
    console.error("Error fetching history:", error);
    return [];
  }
}

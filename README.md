# Simple Payment dApp - Stellar White Belt Level 1

A clean and functional Stellar payment application built for the Stellar Journey to Mastery program (Level 1 – White Belt). This dApp allows users to connect their Stellar wallet, view their balance, and send XLM transactions on the Testnet.

## Features

- **Wallet Integration**: Connect and disconnect functionality using the Freighter wallet extension.
- **Multi-Wallet Support**: Secondary support for MetaMask via the Stellar Snap.
- **Balance Tracking**: Real-time XLM balance display for the connected account.
- **Transaction Flow**: Send XLM payments to any valid Stellar address on Testnet.
- **Transaction History**: View the last 10 operations (Sent/Received) with direct links to Stellar Expert.
- **Feedback System**: Clear success and error messages for all user actions.

## Built With

- [Next.js](https://nextjs.org/) - Frontend Framework
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Stellar SDK](https://github.com/stellar/js-stellar-sdk) - Stellar Network Interaction
- [Freighter API](https://github.com/stellar/freighter) - Wallet Connectivity
- [Lucide React](https://lucide.dev/) - Icon Library

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- [Freighter Wallet](https://www.freighter.app/) browser extension installed.

## Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd simple-app
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Access the app**:
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Screenshots

### 1. Wallet Connected State
![Wallet Connected](./screenshots/wallet-connected.png)
*Address and balance displayed clearly after connection.*

### 2. Successful Transaction
![Transaction Success](./screenshots/transaction-success.png)
*Feedback shown after a successful XLM payment.*

### 3. Transaction History
![Transaction History](./screenshots/transaction-history.png)
*Recent activity sidebar with explorer links.*

## Project Standards

- **Validated Transactions**: All recipient addresses are validated before submission.
- **Precision Handling**: Amounts are automatically formatted to 7 decimal places to meet protocol requirements.
- **Error Diagnostics**: Detailed error codes from the Horizon API are surfaced to the user.
# SimpleDapp

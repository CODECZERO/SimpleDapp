import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Simple Payment dApp",
  description: "Send XLM on Stellar Testnet",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

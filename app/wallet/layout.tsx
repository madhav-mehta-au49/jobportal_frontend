import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Wallet | Joblumin',
  description: 'Manage your wallet points and unlock premium features',
};

export default function WalletLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
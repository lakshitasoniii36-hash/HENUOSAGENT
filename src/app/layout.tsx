import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import GalaxyBackground from '@/components/GalaxyBackground';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AI Automation Platform | HENU OS',
  description: 'Premium AI automation dashboard powered by HENU OS',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <GalaxyBackground />
        <div className="relative z-10">
          {children}
        </div>
      </body>
    </html>
  );
}

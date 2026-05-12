import '@/styles/globals.css';
import type { AppProps } from 'next/app';
import dynamic from 'next/dynamic';
import { ToastProvider } from '@/components/ui/Toast';

// Dynamic import to avoid SSR issues with wallet adapter
const SolanaProvider = dynamic(
  () => import('@/contexts/SolanaProvider'),
  { ssr: false }
);

export default function App({ Component, pageProps }: AppProps) {
  return (
    <SolanaProvider>
      <ToastProvider>
        <Component {...pageProps} />
      </ToastProvider>
    </SolanaProvider>
  );
}

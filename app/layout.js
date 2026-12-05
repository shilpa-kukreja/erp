import './globals.css';
import { QueryProvider } from '@/app/components/providers/QueryProvider';
import { ToastProvider } from '@/app/components/providers/ToastProvider';
import { AuthProvider } from '@/app/components/providers/AuthProvider';
import { ChatWidget } from './components/chat/ChatWidget';

export const metadata = { title: 'ERP', description: 'Manufacturing ERP' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <ToastProvider>
            <AuthProvider>{children}
              <ChatWidget/>
            </AuthProvider>
          </ToastProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
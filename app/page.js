// 'use client';
// import { useEffect } from 'react';
// import { useRouter } from 'next/navigation';
// import { useAuth } from '@/app/components/providers/AuthProvider';

// export default function Home() {
//   const { isAuthenticated, loading } = useAuth();
//   const router = useRouter();
//   useEffect(() => {
//     if (!loading) router.replace(isAuthenticated ? '/dashboard' : '/login');
//   }, [isAuthenticated, loading, router]);
//   return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;
// }

'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/components/providers/AuthProvider';

export default function Home() {
  const { isAuthenticated, user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.replace('/login');
      } else {
        // 👇 ADD THIS ROLE-BASED REDIRECT 👇
        if (user.role === 'store') {
          router.replace('/stock');
        } else if (user.role === 'dispatch') {
          router.replace('/orders/packing');
        } else {
          router.replace('/dashboard');
        }
      }
    }
  }, [isAuthenticated, user, loading, router]);

  return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;
}
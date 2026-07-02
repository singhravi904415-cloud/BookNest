'use client';

import { useEffect } from 'react';
import { initializeSession } from '../lib/api';

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    initializeSession();
  }, []);

  return <>{children}</>;
}

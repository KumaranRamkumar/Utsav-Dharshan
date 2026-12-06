'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

export function useUser() {
  const [user, setUser] = useState(undefined); // undefined = loading, null = logged out
  useEffect(() => {
    api('/auth/me').then(setUser).catch(() => setUser(null));
  }, []);
  return [user, setUser];
}

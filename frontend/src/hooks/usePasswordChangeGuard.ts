import { useMemo } from 'react';
import type { User } from '@supabase/supabase-js';
import type { UserProfile } from '../types';

export function usePasswordChangeGuard(user: User | null, profile: UserProfile | null) {
  return useMemo(() => {
    const bypassEmails = ['leticia.goncalves@foursys.com.br'];

    if (user?.email && bypassEmails.includes(user.email)) {
      return false;
    }

    return Boolean(profile?.first_login || profile?.temp_password);
  }, [user, profile]);
}

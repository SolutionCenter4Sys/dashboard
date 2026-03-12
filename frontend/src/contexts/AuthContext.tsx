import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../supabase';
import type { UserProfile } from '../types';
import type { Session, User } from '@supabase/supabase-js';

interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        console.log('AuthProvider: Starting initialization sequence...');

        if (!supabase) {
            console.error('AuthProvider: Supabase client is null. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
            setLoading(false);
            return;
        }

        // Safety timeout: If auth takes more than 7 seconds, unlock the UI
        const timeoutId = setTimeout(() => {
            console.warn('AuthProvider: Initialization timed out. Forcing loading to false.');
            setLoading(false);
        }, 7000);

        const initAuth = async () => {
            try {
                console.log('AuthProvider: Getting session...');
                const { data: { session }, error } = await supabase.auth.getSession();

                if (error) {
                    console.error('AuthProvider: Session error:', error.message);
                }

                const currentUser = session?.user ?? null;
                console.log('AuthProvider: User detected:', currentUser?.email || 'None');
                setUser(currentUser);

                if (currentUser) {
                    // We don't await this to avoid blocking the main UI if profile fetch is slow
                    fetchProfile(currentUser.id);
                }
            } catch (err) {
                console.error('AuthProvider: initAuth crash:', err);
            } finally {
                console.log('AuthProvider: Initial sequence complete');
                setLoading(false);
                clearTimeout(timeoutId);
            }
        };

        const onAuthStateChange = async (_event: string, session: Session | null) => {
            console.log('AuthProvider: State changed:', _event);
            const currentUser = session?.user ?? null;
            setUser(currentUser);

            if (currentUser) {
                fetchProfile(currentUser.id);
            } else {
                setProfile(null);
            }
            // Ensure loading is false after any major change
            setLoading(false);
        };

        initAuth();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            onAuthStateChange(event, session);
        });

        return () => {
            subscription.unsubscribe();
            clearTimeout(timeoutId);
        };
    }, []);

    const fetchProfile = async (userId: string) => {
        if (!supabase) return;
        console.log('AuthProvider: Fetching profile:', userId);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) {
                console.warn('AuthProvider: Profile fetch issue:', error.message);
                return;
            }

            console.log('AuthProvider: Profile found:', data?.role);
            setProfile(data as UserProfile);
        } catch (err) {
            console.error('AuthProvider: fetchProfile crash:', err);
        }
    };

    const signOut = async () => {
        console.log('AuthProvider: Signing out...');
        if (!supabase) {
            setUser(null);
            setProfile(null);
            return;
        }
        try {
            await supabase.auth.signOut();
            setUser(null);
            setProfile(null);
        } catch (err) {
            console.error('AuthProvider: SignOut error:', err);
        }
    };

    return (
        <AuthContext.Provider value={{ user, profile, loading, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

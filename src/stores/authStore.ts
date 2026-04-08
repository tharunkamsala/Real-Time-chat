import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types';

interface AuthState {
    user: Profile | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    requires2FA: boolean;
    tempUserId: string | null;

    // Actions
    setUser: (user: Profile | null) => void;
    setLoading: (loading: boolean) => void;
    setRequires2FA: (requires: boolean, userId?: string) => void;
    fetchUser: () => Promise<void>;
    updateProfile: (updates: Partial<Profile>) => Promise<void>;
    updateOnlineStatus: (isOnline: boolean) => Promise<void>;
    logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    isLoading: true,
    isAuthenticated: false,
    requires2FA: false,
    tempUserId: null,

    setUser: (user) => set({ user, isAuthenticated: !!user }),

    setLoading: (isLoading) => set({ isLoading }),

    setRequires2FA: (requires2FA, userId) =>
        set({ requires2FA, tempUserId: userId || null }),

    fetchUser: async () => {
        const supabase = createClient();

        try {
            set({ isLoading: true });

            const { data: { user: authUser } } = await supabase.auth.getUser();

            if (!authUser) {
                set({ user: null, isAuthenticated: false, isLoading: false });
                return;
            }

            let { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', authUser.id)
                .single();

            // If profile doesn't exist, create it
            if (!profile) {
                const { data: newProfile, error: createError } = await supabase
                    .from('profiles')
                    .insert({
                        id: authUser.id,
                        email: authUser.email || '',
                        full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'User',
                        status_message: 'Hey there! I am using WhisperWeb',
                    })
                    .select()
                    .single();

                if (!createError && newProfile) {
                    profile = newProfile;
                }
            }

            if (profile) {
                set({ user: profile, isAuthenticated: true });

                // Update online status
                await supabase
                    .from('profiles')
                    .update({ is_online: true, last_seen: new Date().toISOString() })
                    .eq('id', authUser.id);
            }
        } catch (error) {
            console.error('Error fetching user:', error);
        } finally {
            set({ isLoading: false });
        }
    },

    updateProfile: async (updates) => {
        const supabase = createClient();
        const { user } = get();

        if (!user) return;

        const { error } = await supabase
            .from('profiles')
            .update({ ...updates, updated_at: new Date().toISOString() })
            .eq('id', user.id);

        if (!error) {
            set({ user: { ...user, ...updates } });
        }
    },

    updateOnlineStatus: async (isOnline) => {
        const supabase = createClient();
        const { user } = get();

        if (!user) return;

        await supabase
            .from('profiles')
            .update({
                is_online: isOnline,
                last_seen: new Date().toISOString()
            })
            .eq('id', user.id);
    },

    logout: async () => {
        const supabase = createClient();
        const { user } = get();

        if (user) {
            // Set offline before logging out
            await supabase
                .from('profiles')
                .update({ is_online: false, last_seen: new Date().toISOString() })
                .eq('id', user.id);
        }

        await supabase.auth.signOut();
        set({
            user: null,
            isAuthenticated: false,
            requires2FA: false,
            tempUserId: null
        });
    },
}));

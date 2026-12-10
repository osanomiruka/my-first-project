import { computed, inject, Injectable, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

export type UserRole = 'customer' | 'admin';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private supabase = inject(SupabaseService);

  readonly currentUser = signal<AuthUser | null>(null);
  readonly isLoggedIn = computed(() => this.currentUser() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

  constructor() {
    void this.restoreSession();
  }

  private async restoreSession() {
    const { data } = await this.supabase.client.auth.getSession();
    if (data.session?.user) {
      await this.loadUserProfile(data.session.user.id, data.session.user.email ?? '');
    }
  }

  async login(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
    const { data, error } = await this.supabase.client.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return { ok: false, error: error?.message ?? 'Invalid login credentials.' };
    }

    await this.loadUserProfile(data.user.id, data.user.email ?? email);
    return { ok: true };
  }

  private async loadUserProfile(userId: string, email: string) {
    const { data: adminRow } = await this.supabase.client
      .from('administrators')
      .select('id')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    const { data: profileRow } = await this.supabase.client
      .from('users')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle();

    this.currentUser.set({
      id: userId,
      fullName: profileRow?.['full_name'] ?? email,
      email,
      role: adminRow ? 'admin' : 'customer',
    });
  }

  async logout() {
    await this.supabase.client.auth.signOut();
    this.currentUser.set(null);
  }
}
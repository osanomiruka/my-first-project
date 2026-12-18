import { computed, inject, Injectable, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

export type PoultryCategory = 'All' | 'Chicks' | 'Fresh Eggs' | 'Other Poultry Products';

export interface PoultryProduct {
  id: string;
  name: string;
  category: Exclude<PoultryCategory, 'All'>;
  description: string;
  price: number;
  unit: string;
  stock: number;
  available: boolean;
  image: string;
}

export interface CartItem {
  product: PoultryProduct;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class PoultryService {
  private supabase = inject(SupabaseService);

  readonly products = signal<PoultryProduct[]>([]);
  readonly cart = signal<CartItem[]>([]);

  readonly cartCount = computed(() =>
    this.cart().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly cartTotal = computed(() =>
    this.cart().reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  );

  constructor() {
    void this.loadProductsFromSupabase();
  }

  async loadProductsFromSupabase() {
    const { data, error } = await this.supabase.client
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      console.error('Supabase products load error:', error?.message);
      return;
    }

    this.products.set(
      data.map((row: any) => ({
        id: row.id,
        name: row.name,
        category: row.category as Exclude<PoultryCategory, 'All'>,
        description: row.description,
        price: Number(row.price),
        unit: row.unit,
        stock: Number(row.stock),
        available: Boolean(row.available),
        image: row.image_url ?? '',
      }))
    );
  }

  async addProductToSupabase(product: Omit<PoultryProduct, 'id'>) {
    const newId = crypto.randomUUID();
    const newProduct: PoultryProduct = { id: newId, ...product };
    this.products.update((list) => [newProduct, ...list]);

    const { error } = await this.supabase.client.from('products').insert({
      id: newId,
      name: product.name,
      category: product.category,
      description: product.description,
      price: product.price,
      unit: product.unit,
      stock: product.stock,
      available: product.available,
      image_url: product.image,
    });

    if (error) {
      console.error('Supabase product insert error:', error.message);
    }
  }

  async updateProductInSupabase(
    id: string,
    updates: Partial<Omit<PoultryProduct, 'id'>>
  ) {
    this.products.update((list) =>
      list.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );

    const dbPayload: Record<string, unknown> = { ...updates };
    if ('image' in updates) {
      dbPayload['image_url'] = updates.image;
      delete dbPayload['image'];
    }

    const { error } = await this.supabase.client
      .from('products')
      .update(dbPayload)
      .eq('id', id);

    if (error) {
      console.error('Supabase product update error:', error.message);
    }
  }

  async deleteProductFromSupabase(id: string) {
    this.products.update((list) => list.filter((p) => p.id !== id));

    const { error } = await this.supabase.client
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Supabase product delete error:', error.message);
    }
  }

  addToCart(product: PoultryProduct, quantity = 1) {
    if (!product.available || quantity <= 0) return;

    this.cart.update((items) => {
      const existing = items.find((i) => i.product.id === product.id);
      if (existing) {
        return items.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...items, { product, quantity }];
    });
  }

  updateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }
    this.cart.update((items) =>
      items.map((i) => (i.product.id === productId ? { ...i, quantity } : i))
    );
  }

  removeFromCart(productId: string) {
    this.cart.update((items) => items.filter((i) => i.product.id !== productId));
  }

  clearCart() {
    this.cart.set([]);
  }
}
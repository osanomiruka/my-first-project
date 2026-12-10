import { computed, Injectable, signal } from '@angular/core';

export type PoultryCategory = 'All' | 'Chicks' | 'Fresh Eggs' | 'Other Poultry Products';

export interface PoultryProduct {
  id: string;
  name: string;
  category: Exclude<PoultryCategory, 'All'>;
  description: string;
  price: number; // in KSh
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
  readonly products = signal<PoultryProduct[]>([
    {
      id: 'kienyeji-chicks',
      name: 'Day-Old Improved Kienyeji Chicks',
      category: 'Chicks',
      description: 'Hardy, vaccinated chicks with high survival rates for backyard or commercial farming.',
      price: 120,
      unit: 'per chick',
      stock: 250,
      available: true,
      image: 'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'broiler-chicks',
      name: 'Day-Old Broiler Chicks',
      category: 'Chicks',
      description: 'Fast-growing, healthy broiler chicks ready for brooding.',
      price: 110,
      unit: 'per chick',
      stock: 180,
      available: true,
      image: 'https://images.unsplash.com/photo-1598965675045-45c5e72c7d05?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'kienyeji-eggs',
      name: 'Fresh Kienyeji Eggs (Tray of 30)',
      category: 'Fresh Eggs',
      description: 'Farm-fresh, rich yellow-yolk eggs collected daily from free-range hens.',
      price: 450,
      unit: 'per tray',
      stock: 40,
      available: true,
      image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'layer-eggs',
      name: 'Grade A White/Brown Eggs (Tray of 30)',
      category: 'Fresh Eggs',
      description: 'Clean, sorted large farm eggs packed securely for home or bakery use.',
      price: 380,
      unit: 'per tray',
      stock: 60,
      available: true,
      image: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'dressed-chicken',
      name: 'Whole Dressed Broiler Chicken',
      category: 'Other Poultry Products',
      description: 'Hygienically processed, tender whole chicken (approx. 1.5 kg) ready for cooking.',
      price: 650,
      unit: 'per bird',
      stock: 25,
      available: true,
      image: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'chick-mash',
      name: 'Starter Chick Mash (10 kg Bag)',
      category: 'Other Poultry Products',
      description: 'Balanced high-protein feed formulated for healthy early chick growth.',
      price: 950,
      unit: 'per bag',
      stock: 0,
      available: false,
      image: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=600&q=80',
    },
  ]);

  readonly cart = signal<CartItem[]>([]);

  readonly cartCount = computed(() =>
    this.cart().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly cartTotal = computed(() =>
    this.cart().reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  );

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
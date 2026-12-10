import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideMinus,
  LucidePlus,
  LucideShoppingBag,
  LucideShoppingCart,
  LucideTrash2,
} from '@lucide/angular';
import {
  PoultryCategory,
  PoultryProduct,
  PoultryService,
} from '../../core/services/poultry.service';

@Component({
  selector: 'app-poultry-shop',
  imports: [
    RouterLink,
    LucideShoppingBag,
    LucideShoppingCart,
    LucidePlus,
    LucideMinus,
    LucideTrash2,
    LucideArrowRight,
  ],
  templateUrl: './poultry-shop.html',
  styleUrl: './poultry-shop.css',
})
export class PoultryShop {
  private poultryService = inject(PoultryService);

  readonly categories: PoultryCategory[] = [
    'All',
    'Chicks',
    'Fresh Eggs',
    'Other Poultry Products',
  ];
  readonly selectedCategory = signal<PoultryCategory>('All');
  readonly quantities = signal<Record<string, number>>({});

  readonly products = this.poultryService.products;
  readonly cart = this.poultryService.cart;
  readonly cartCount = this.poultryService.cartCount;
  readonly cartTotal = this.poultryService.cartTotal;

  readonly filteredProducts = computed(() => {
    const cat = this.selectedCategory();
    if (cat === 'All') return this.products();
    return this.products().filter((p) => p.category === cat);
  });

  getQty(productId: string): number {
    return this.quantities()[productId] ?? 1;
  }

  changeQty(productId: string, delta: number) {
    const next = Math.max(1, this.getQty(productId) + delta);
    this.quantities.update((q) => ({ ...q, [productId]: next }));
  }

  addToCart(product: PoultryProduct) {
    this.poultryService.addToCart(product, this.getQty(product.id));
    this.quantities.update((q) => ({ ...q, [product.id]: 1 }));
  }

  buyNow(product: PoultryProduct) {
    this.addToCart(product);
    document.getElementById('cart-section')?.scrollIntoView({ behavior: 'smooth' });
  }

  updateCartQty(productId: string, qty: number) {
    this.poultryService.updateQuantity(productId, qty);
  }

  removeItem(productId: string) {
    this.poultryService.removeFromCart(productId);
  }
}
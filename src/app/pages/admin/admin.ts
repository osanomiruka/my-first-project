import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  LucideCheckCircle,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMessageCircle,
  LucideMonitor,
  LucidePlus,
  LucideSearch,
  LucideShoppingBag,
} from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../core/config/business.config';
import { AuthService } from '../../core/services/auth.service';
import { CyberRequestStatus, CyberService } from '../../core/services/cyber.service';
import {
  OrderService,
  OrderStatus,
  PaymentStatus,
} from '../../core/services/order.service';
import { PoultryCategory, PoultryService } from '../../core/services/poultry.service';

@Component({
  selector: 'app-admin',
  imports: [
    ReactiveFormsModule,
    LucideLayoutDashboard,
    LucideShoppingBag,
    LucideMonitor,
    LucideLogOut,
    LucidePlus,
    LucideCheckCircle,
    LucideMessageCircle,
    LucideSearch,
  ],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private poultryService = inject(PoultryService);
  private orderService = inject(OrderService);
  private cyberService = inject(CyberService);

  readonly business = BUSINESS_CONFIG;
  readonly activeTab = signal<'overview' | 'poultry' | 'cyber'>('overview');
  readonly searchQuery = signal('');
  readonly dateFilter = signal('');

  readonly products = this.poultryService.products;
  readonly orders = this.orderService.orders;
  readonly paymentConfig = this.orderService.paymentConfig;
  readonly cyberServices = this.cyberService.services;
  readonly cyberRequests = this.cyberService.requests;

  readonly orderStatuses: OrderStatus[] = [
    'New Order',
    'Confirmed',
    'Processing',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
  ];
  readonly cyberStatuses: CyberRequestStatus[] = [
    'New',
    'In Progress',
    'Completed',
    'Cancelled',
  ];

  ngOnInit() {
    void this.cyberService.loadRequestsFromSupabase();
    void this.orderService.loadOrdersFromSupabase();
  }

  readonly totalSales = computed(() =>
    this.orders()
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0)
  );
  readonly pendingPayments = computed(
    () => this.orders().filter((o) => o.paymentStatus === 'Pending').length
  );
  readonly completedDeliveries = computed(
    () => this.orders().filter((o) => o.orderStatus === 'Delivered').length
  );

  readonly filteredOrders = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const d = this.dateFilter();
    return this.orders().filter((o) => {
      const matchesQuery =
        !q ||
        o.orderRef.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.includes(q);
      const matchesDate = !d || o.createdAt.startsWith(d);
      return matchesQuery && matchesDate;
    });
  });

  readonly filteredRequests = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const d = this.dateFilter();
    return this.cyberRequests().filter((r) => {
      const matchesQuery =
        !q ||
        r.referenceNumber.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.serviceRequired.toLowerCase().includes(q);
      const matchesDate = !d || r.createdAt.startsWith(d);
      return matchesQuery && matchesDate;
    });
  });

  readonly newProductForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    category: ['Fresh Eggs' as Exclude<PoultryCategory, 'All'>, Validators.required],
    price: [450, [Validators.required, Validators.min(1)]],
    unit: ['per tray', Validators.required],
    stock: [20, [Validators.required, Validators.min(0)]],
    description: ['', Validators.required],
    image: ['https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=600&q=80'],
  });

  readonly newCyberForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    priceLabel: ['From KSh 200', Validators.required],
    categoryTag: ['General', Validators.required],
    description: ['', Validators.required],
  });

  addProduct() {
    if (this.newProductForm.invalid) return;
    const val = this.newProductForm.getRawValue();
    this.poultryService.products.update((list) => [
      { id: 'prod-' + Date.now(), ...val, available: val.stock > 0 },
      ...list,
    ]);
    this.newProductForm.reset({
      category: 'Fresh Eggs',
      price: 450,
      unit: 'per tray',
      stock: 20,
      image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=600&q=80',
    });
  }

  toggleProductAvailability(id: string) {
    this.poultryService.products.update((list) =>
      list.map((p) => (p.id === id ? { ...p, available: !p.available } : p))
    );
  }

  updateProductPrice(id: string, newPrice: string) {
    const price = Number(newPrice);
    if (Number.isNaN(price) || price < 0) return;
    this.poultryService.products.update((list) =>
      list.map((p) => (p.id === id ? { ...p, price } : p))
    );
  }

  updateProductStock(id: string, newStock: string) {
    const stock = Number(newStock);
    if (Number.isNaN(stock) || stock < 0) return;
    this.poultryService.products.update((list) =>
      list.map((p) => (p.id === id ? { ...p, stock, available: stock > 0 } : p))
    );
  }

  updateOrderStatus(orderRef: string, status: string) {
    const nextStatus = status as OrderStatus;
    this.orderService.orders.update((list) =>
      list.map((o) => (o.orderRef === orderRef ? { ...o, orderStatus: nextStatus } : o))
    );
    void this.orderService.updateOrderStatusInSupabase(orderRef, nextStatus);
  }

  updatePaymentStatus(orderRef: string, status: PaymentStatus) {
    this.orderService.orders.update((list) =>
      list.map((o) => (o.orderRef === orderRef ? { ...o, paymentStatus: status } : o))
    );
    void this.orderService.updatePaymentStatusInSupabase(orderRef, status);
  }

  togglePaymentOption(key: 'mpesaEnabled' | 'cashOnDeliveryEnabled' | 'payOnDeliveryEnabled') {
    this.orderService.paymentConfig.update((cfg) => ({ ...cfg, [key]: !cfg[key] }));
  }

  addCyberService() {
    if (this.newCyberForm.invalid) return;
    const val = this.newCyberForm.getRawValue();
    this.cyberService.services.update((list) => [
      { id: 'cyb-' + Date.now(), ...val, priceAmount: null },
      ...list,
    ]);
    this.newCyberForm.reset({ priceLabel: 'From KSh 200', categoryTag: 'General' });
  }

  updateCyberPrice(id: string, priceLabel: string) {
    this.cyberService.services.update((list) =>
      list.map((s) => (s.id === id ? { ...s, priceLabel } : s))
    );
  }

 updateCyberRequestStatus(ref: string, status: string) {
    const nextStatus = status as CyberRequestStatus;
    this.cyberService.requests.update((list) =>
      list.map((r) =>
        r.referenceNumber === ref ? { ...r, status: nextStatus } : r
      )
    );
    void this.cyberService.updateRequestStatusInSupabase(ref, nextStatus);
  }

  getWhatsappCustomerUrl(phone: string, ref: string): string {
    const digits = phone.replace(/\D/g, '').replace(/^0/, '254');
    return `https://wa.me/${digits}?text=${encodeURIComponent(
      `Hello, this is ${this.business.shortName} regarding your reference ${ref}.`
    )}`;
  }

  async logout() {
    await this.auth.logout();
    this.router.navigate(['/login']);
  }
}
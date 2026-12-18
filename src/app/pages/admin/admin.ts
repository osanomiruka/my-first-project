import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  LucideCheckCircle,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMessageCircle,
  LucideMonitor,
  LucidePencil,
  LucidePlus,
  LucideSearch,
  LucideShoppingBag,
  LucideTrash2,
} from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../core/config/business.config';
import { AuthService } from '../../core/services/auth.service';
import {
  CyberRequestStatus,
  CyberService,
  CyberServiceItem,
} from '../../core/services/cyber.service';
import {
  OrderService,
  OrderStatus,
  PaymentStatus,
} from '../../core/services/order.service';
import {
  PoultryCategory,
  PoultryProduct,
  PoultryService,
} from '../../core/services/poultry.service';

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
    LucidePencil,
    LucideTrash2,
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
  readonly editingProductId = signal<string | null>(null);
  readonly editingCyberId = signal<string | null>(null);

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
    void this.poultryService.loadProductsFromSupabase();
    void this.cyberService.loadServicesFromSupabase();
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

  readonly productForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    category: ['Fresh Eggs' as Exclude<PoultryCategory, 'All'>, Validators.required],
    price: [450, [Validators.required, Validators.min(1)]],
    unit: ['per tray', Validators.required],
    stock: [20, [Validators.required, Validators.min(0)]],
    description: ['', Validators.required],
    image: ['https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=600&q=80'],
  });

  readonly cyberForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    priceLabel: ['From KSh 200', Validators.required],
    categoryTag: ['General', Validators.required],
    description: ['', Validators.required],
  });

  startEditProduct(p: PoultryProduct) {
    this.editingProductId.set(p.id);
    this.productForm.setValue({
      name: p.name,
      category: p.category,
      price: p.price,
      unit: p.unit,
      stock: p.stock,
      description: p.description,
      image: p.image,
    });
  }

  cancelEditProduct() {
    this.editingProductId.set(null);
    this.productForm.reset({
      category: 'Fresh Eggs',
      price: 450,
      unit: 'per tray',
      stock: 20,
      image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=600&q=80',
    });
  }

  saveProduct() {
    if (this.productForm.invalid) return;
    const val = this.productForm.getRawValue();
    const editId = this.editingProductId();

    if (editId) {
      void this.poultryService.updateProductInSupabase(editId, {
        ...val,
        available: val.stock > 0,
      });
    } else {
      void this.poultryService.addProductToSupabase({
        ...val,
        available: val.stock > 0,
      });
    }
    this.cancelEditProduct();
  }

  deleteProduct(p: PoultryProduct) {
    if (!confirm(`Delete "${p.name}" from the shop?`)) return;
    void this.poultryService.deleteProductFromSupabase(p.id);
    if (this.editingProductId() === p.id) this.cancelEditProduct();
  }

  toggleProductAvailability(id: string) {
    const current = this.products().find((p) => p.id === id);
    if (!current) return;
    void this.poultryService.updateProductInSupabase(id, { available: !current.available });
  }

  updateProductPrice(id: string, newPrice: string) {
    const price = Number(newPrice);
    if (Number.isNaN(price) || price < 0) return;
    void this.poultryService.updateProductInSupabase(id, { price });
  }

  updateProductStock(id: string, newStock: string) {
    const stock = Number(newStock);
    if (Number.isNaN(stock) || stock < 0) return;
    void this.poultryService.updateProductInSupabase(id, { stock, available: stock > 0 });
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

  startEditCyber(s: CyberServiceItem) {
    this.editingCyberId.set(s.id);
    this.cyberForm.setValue({
      name: s.name,
      priceLabel: s.priceLabel,
      categoryTag: s.categoryTag,
      description: s.description,
    });
  }

  cancelEditCyber() {
    this.editingCyberId.set(null);
    this.cyberForm.reset({ priceLabel: 'From KSh 200', categoryTag: 'General' });
  }

  saveCyberService() {
    if (this.cyberForm.invalid) return;
    const val = this.cyberForm.getRawValue();
    const editId = this.editingCyberId();

    if (editId) {
      void this.cyberService.updateServiceInSupabase(editId, val);
    } else {
      void this.cyberService.addServiceToSupabase({ ...val, priceAmount: null });
    }
    this.cancelEditCyber();
  }

  deleteCyberService(s: CyberServiceItem) {
    if (!confirm(`Delete "${s.name}" from Cyber Services?`)) return;
    void this.cyberService.deleteServiceFromSupabase(s.id);
    if (this.editingCyberId() === s.id) this.cancelEditCyber();
  }

  updateCyberPrice(id: string, priceLabel: string) {
    void this.cyberService.updateServiceInSupabase(id, { priceLabel });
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
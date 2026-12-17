import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  LucideCheckCircle,
  LucideCreditCard,
  LucideMessageCircle,
  LucideShieldAlert,
  LucideShoppingBag,
} from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../core/config/business.config';
import { OrderService, PaymentMethod, PoultryOrder } from '../../core/services/order.service';
import { PoultryService } from '../../core/services/poultry.service';

@Component({
  selector: 'app-checkout',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    LucideShoppingBag,
    LucideCreditCard,
    LucideCheckCircle,
    LucideMessageCircle,
    LucideShieldAlert,
  ],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  private fb = inject(FormBuilder);
  private poultryService = inject(PoultryService);
  private orderService = inject(OrderService);

  readonly business = BUSINESS_CONFIG;
  readonly cart = this.poultryService.cart;
  readonly cartTotal = this.poultryService.cartTotal;
  readonly paymentConfig = this.orderService.paymentConfig;

  readonly confirmedOrder = signal<PoultryOrder | null>(null);
  readonly paymentNote = signal<string | null>(null);
  readonly submitting = signal(false);

  readonly checkoutForm = this.fb.nonNullable.group({
    customerName: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.minLength(9)]],
    customerEmail: ['', [Validators.email]],
    deliveryLocation: ['', [Validators.required, Validators.minLength(3)]],
    deliveryInstructions: [''],
    paymentMethod: ['mpesa' as PaymentMethod, Validators.required],
  });

  async submitOrder() {
    if (this.checkoutForm.invalid || this.cart().length === 0) {
      this.checkoutForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const val = this.checkoutForm.getRawValue();

    const order = this.orderService.placeOrder({
      customerName: val.customerName,
      phone: val.phone,
      customerEmail: val.customerEmail,
      deliveryLocation: val.deliveryLocation,
      deliveryInstructions: val.deliveryInstructions,
      items: [...this.cart()],
      totalAmount: this.cartTotal(),
      paymentMethod: val.paymentMethod,
    });

    if (val.paymentMethod === 'mpesa') {
      try {
        const res = await this.orderService.initiateMpesaStkPush(order);
        this.paymentNote.set(res.note);
      } catch {
        this.paymentNote.set('Order saved as Pending. M-Pesa server could not be reached right now.');
      }
    } else {
      this.paymentNote.set('Order saved as Pending. You will pay upon delivery.');
    }

    this.confirmedOrder.set(order);
    this.poultryService.clearCart();
    this.submitting.set(false);
  }

  getWhatsappOrderUrl(order: PoultryOrder): string {
    const msg = encodeURIComponent(
      `Hello ${this.business.shortName}, I just placed Poultry Order ${order.orderRef} (Total: KSh ${order.totalAmount}) for delivery to ${order.deliveryLocation}.`
    );
    return `https://wa.me/${this.business.whatsappNumber}?text=${msg}`;
  }
}
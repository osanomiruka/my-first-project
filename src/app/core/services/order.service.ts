import { inject, Injectable, signal } from '@angular/core';
import { CartItem } from './poultry.service';
import { SupabaseService } from './supabase.service';

export type PaymentMethod = 'mpesa' | 'cash_on_delivery' | 'pay_on_delivery';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed';
export type OrderStatus =
  | 'New Order'
  | 'Confirmed'
  | 'Processing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface PaymentOptionConfig {
  mpesaEnabled: boolean;
  cashOnDeliveryEnabled: boolean;
  payOnDeliveryEnabled: boolean;
  mpesaEndpointUrl: string;
}

export interface PoultryOrder {
  orderRef: string;
  customerName: string;
  phone: string;
  customerEmail?: string;
  deliveryLocation: string;
  deliveryInstructions: string;
  items: CartItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  mpesaCheckoutRequestId?: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private supabase = inject(SupabaseService);

  readonly paymentConfig = signal<PaymentOptionConfig>({
    mpesaEnabled: true,
    cashOnDeliveryEnabled: true,
    payOnDeliveryEnabled: true,
    mpesaEndpointUrl: 'https://fzmruzoharhvtfdapgqa.supabase.co/functions/v1/mpesa-stk-push',
  });

  readonly orders = signal<PoultryOrder[]>([]);

  placeOrder(data: {
    customerName: string;
    phone: string;
    customerEmail?: string;
    deliveryLocation: string;
    deliveryInstructions: string;
    items: CartItem[];
    totalAmount: number;
    paymentMethod: PaymentMethod;
  }): PoultryOrder {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const orderRef = `ORD-${new Date().getFullYear()}-${randomNum}`;

    const newOrder: PoultryOrder = {
      ...data,
      orderRef,
      paymentStatus: 'Pending',
      orderStatus: 'New Order',
      createdAt: new Date().toISOString(),
    };

    this.orders.update((list) => [newOrder, ...list]);
    void this.saveOrderToSupabase(newOrder);
    return newOrder;
  }

  private async saveOrderToSupabase(order: PoultryOrder) {
    const orderId = crypto.randomUUID();

    const { error: orderErr } = await this.supabase.client
      .from('poultry_orders')
      .insert({
        id: orderId,
        order_ref: order.orderRef,
        total_amount: order.totalAmount,
        order_status: order.orderStatus,
      });

    if (orderErr) {
      console.error('Supabase order insert error:', orderErr.message);
      return;
    }

    await this.supabase.client.from('order_items').insert(
      order.items.map((item) => ({
        order_id: orderId,
        product_name: item.product.name,
        unit_price: item.product.price,
        quantity: item.quantity,
        subtotal: item.product.price * item.quantity,
      }))
    );

    await this.supabase.client.from('delivery_details').insert({
      order_id: orderId,
      recipient_name: order.customerName,
      phone: order.phone,
      delivery_location: order.deliveryLocation,
      instructions: order.deliveryInstructions || null,
    });

    await this.supabase.client.from('payments').insert({
      order_id: orderId,
      payment_method: order.paymentMethod,
      payment_status: order.paymentStatus,
      amount: order.totalAmount,
    });

    const summary = order.items
      .map((i) => `${i.product.name} x${i.quantity}`)
      .join(', ') + ` — Delivery to: ${order.deliveryLocation}`;

    await this.supabase.client.functions.invoke('send-confirmation-email', {
      body: {
        type: 'poultry',
        reference: order.orderRef,
        customerName: order.customerName,
        customerEmail: order.customerEmail || null,
        phone: order.phone,
        summary,
        totalAmount: order.totalAmount,
      },
    });
  }

  async loadOrdersFromSupabase() {
    const { data, error } = await this.supabase.client
      .from('poultry_orders')
      .select(`
        id,
        order_ref,
        total_amount,
        order_status,
        created_at,
        delivery_details (recipient_name, phone, delivery_location, instructions),
        payments (payment_method, payment_status)
      `)
      .order('created_at', { ascending: false });

    if (error || !data) {
      console.error('Supabase orders load error:', error?.message);
      return;
    }

    this.orders.set(
      data.map((row: any) => {
        const delivery = Array.isArray(row.delivery_details)
          ? row.delivery_details[0]
          : row.delivery_details;
        const payment = Array.isArray(row.payments) ? row.payments[0] : row.payments;

        return {
          orderRef: row.order_ref,
          customerName: delivery?.recipient_name ?? 'Customer',
          phone: delivery?.phone ?? '',
          deliveryLocation: delivery?.delivery_location ?? '',
          deliveryInstructions: delivery?.instructions ?? '',
          items: [],
          totalAmount: Number(row.total_amount),
          paymentMethod: (payment?.payment_method ?? 'mpesa') as PaymentMethod,
          paymentStatus: (payment?.payment_status ?? 'Pending') as PaymentStatus,
          orderStatus: row.order_status as OrderStatus,
          createdAt: row.created_at,
        };
      })
    );
  }

  async updateOrderStatusInSupabase(orderRef: string, orderStatus: OrderStatus) {
    await this.supabase.client
      .from('poultry_orders')
      .update({ order_status: orderStatus })
      .eq('order_ref', orderRef);
  }

  async updatePaymentStatusInSupabase(orderRef: string, paymentStatus: PaymentStatus) {
    const { data: orderRow, error: findErr } = await this.supabase.client
      .from('poultry_orders')
      .select('id')
      .eq('order_ref', orderRef)
      .single();

    if (findErr || !orderRow) {
      console.error('Supabase order lookup error:', findErr?.message);
      return;
    }

    const { error: payErr } = await this.supabase.client
      .from('payments')
      .update({
        payment_status: paymentStatus,
        confirmed_at: paymentStatus === 'Paid' ? new Date().toISOString() : null,
      })
      .eq('order_id', orderRow.id);

    if (payErr) {
      console.error('Supabase payment update error:', payErr.message);
    }
  }

  async initiateMpesaStkPush(order: PoultryOrder): Promise<{ initiated: boolean; note: string }> {
    const endpoint = this.paymentConfig().mpesaEndpointUrl;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderRef: order.orderRef,
          phone: order.phone,
          amount: order.totalAmount,
        }),
      });
      if (!response.ok) throw new Error('Edge function not deployed yet');
      return {
        initiated: true,
        note: 'STK Push sent to your phone. Payment stays Pending until Safaricom callback confirms.',
      };
    } catch {
      return {
        initiated: false,
        note: 'Order saved in Supabase as Pending. Deploy the mpesa-stk-push Edge Function to trigger live M-Pesa prompts.',
      };
    }
  }
}
import { inject, Injectable, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface CyberServiceItem {
  id: string;
  name: string;
  description: string;
  priceLabel: string;
  priceAmount: number | null;
  categoryTag: string;
}

export type CyberRequestStatus = 'New' | 'In Progress' | 'Completed' | 'Cancelled';

export interface CyberServiceRequest {
  referenceNumber: string;
  fullName: string;
  phone: string;
  email: string;
  serviceRequired: string;
  instructions: string;
  attachmentName: string | null;
  status: CyberRequestStatus;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class CyberService {
  private supabase = inject(SupabaseService);

  readonly services = signal<CyberServiceItem[]>([]);
  readonly requests = signal<CyberServiceRequest[]>([]);

  constructor() {
    void this.loadServicesFromSupabase();
  }

  async loadServicesFromSupabase() {
    const { data, error } = await this.supabase.client
      .from('cyber_services')
      .select('*')
      .eq('is_active', true);

    if (error || !data) {
      console.error('Supabase cyber services load error:', error?.message);
      return;
    }

    this.services.set(
      data.map((row: any) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        priceLabel: row.price_label,
        priceAmount: row.price_amount !== null ? Number(row.price_amount) : null,
        categoryTag: row.category_tag,
      }))
    );
  }

  async addServiceToSupabase(service: Omit<CyberServiceItem, 'id'>) {
    const newId = crypto.randomUUID();
    this.services.update((list) => [{ id: newId, ...service }, ...list]);

    const { error } = await this.supabase.client.from('cyber_services').insert({
      id: newId,
      name: service.name,
      description: service.description,
      price_label: service.priceLabel,
      price_amount: service.priceAmount,
      category_tag: service.categoryTag,
      is_active: true,
    });

    if (error) {
      console.error('Supabase cyber service insert error:', error.message);
    }
  }

  async updateServiceInSupabase(
    id: string,
    updates: Partial<Pick<CyberServiceItem, 'name' | 'description' | 'priceLabel' | 'categoryTag'>>
  ) {
    this.services.update((list) =>
      list.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );

    const dbPayload: Record<string, unknown> = {};
    if (updates.name !== undefined) dbPayload['name'] = updates.name;
    if (updates.description !== undefined) dbPayload['description'] = updates.description;
    if (updates.priceLabel !== undefined) dbPayload['price_label'] = updates.priceLabel;
    if (updates.categoryTag !== undefined) dbPayload['category_tag'] = updates.categoryTag;

    const { error } = await this.supabase.client
      .from('cyber_services')
      .update(dbPayload)
      .eq('id', id);

    if (error) {
      console.error('Supabase cyber service update error:', error.message);
    }
  }

  async deleteServiceFromSupabase(id: string) {
    this.services.update((list) => list.filter((s) => s.id !== id));

    const { error } = await this.supabase.client
      .from('cyber_services')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Supabase cyber service delete error:', error.message);
    }
  }

  submitRequest(data: Omit<CyberServiceRequest, 'referenceNumber' | 'status' | 'createdAt'>): CyberServiceRequest {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const referenceNumber = `CYB-${new Date().getFullYear()}-${randomNum}`;
    const newRequest: CyberServiceRequest = {
      ...data,
      referenceNumber,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    this.requests.update((list) => [newRequest, ...list]);
    void this.saveRequestToSupabase(newRequest);
    return newRequest;
  }

  private async saveRequestToSupabase(req: CyberServiceRequest) {
    const { error } = await this.supabase.client
      .from('cyber_service_requests')
      .insert({
        reference_number: req.referenceNumber,
        full_name: req.fullName,
        phone: req.phone,
        email: req.email || null,
        service_required: req.serviceRequired,
        instructions: req.instructions || null,
        attachment_path: req.attachmentName,
        status: req.status,
      });

    if (error) {
      console.error('Supabase cyber request insert error:', error.message);
    }

    await this.supabase.client.functions.invoke('send-confirmation-email', {
      body: {
        type: 'cyber',
        reference: req.referenceNumber,
        customerName: req.fullName,
        customerEmail: req.email || null,
        phone: req.phone,
        summary: `${req.serviceRequired}${req.instructions ? ' — ' + req.instructions : ''}`,
      },
    });
  }

  async loadRequestsFromSupabase() {
    const { data, error } = await this.supabase.client
      .from('cyber_service_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      this.requests.set(
        data.map((row) => ({
          referenceNumber: row['reference_number'],
          fullName: row['full_name'],
          phone: row['phone'],
          email: row['email'] ?? '',
          serviceRequired: row['service_required'],
          instructions: row['instructions'] ?? '',
          attachmentName: row['attachment_path'],
          status: row['status'] as CyberRequestStatus,
          createdAt: row['created_at'],
        }))
      );
    }
  }

  async updateRequestStatusInSupabase(referenceNumber: string, status: CyberRequestStatus) {
    const { error } = await this.supabase.client
      .from('cyber_service_requests')
      .update({ status })
      .eq('reference_number', referenceNumber);

    if (error) {
      console.error('Supabase cyber status update error:', error.message);
    }
  }
}
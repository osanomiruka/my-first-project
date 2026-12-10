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

  readonly services = signal<CyberServiceItem[]>([
    {
      id: 'printing',
      name: 'Printing and Photocopying',
      description: 'Fast black-and-white or full-color printing and high-speed photocopying.',
      priceLabel: 'From KSh 10 / page',
      priceAmount: 10,
      categoryTag: 'Documents',
    },
    {
      id: 'typing',
      name: 'Document Typing and Formatting',
      description: 'Clean typing, editing, and professional formatting for letters, reports, and projects.',
      priceLabel: 'From KSh 50 / page',
      priceAmount: 50,
      categoryTag: 'Documents',
    },
    {
      id: 'scanning',
      name: 'Scanning and Document Conversion',
      description: 'High-resolution scanning and PDF/Word conversion sent straight to your email or WhatsApp.',
      priceLabel: 'KSh 20 / page',
      priceAmount: 20,
      categoryTag: 'Documents',
    },
    {
      id: 'cv-prep',
      name: 'CV and Application Letter Preparation',
      description: 'Modern, employer-ready CVs and tailored cover letters that stand out.',
      priceLabel: 'From KSh 300',
      priceAmount: 300,
      categoryTag: 'Career',
    },
    {
      id: 'job-apps',
      name: 'Online Job Applications',
      description: 'Guided account creation, profile updates, and online job portal submissions.',
      priceLabel: 'From KSh 200',
      priceAmount: 200,
      categoryTag: 'Career',
    },
    {
      id: 'kra',
      name: 'KRA-Related Services',
      description: 'KRA PIN registration, nil returns, employment returns, and tax compliance certificates.',
      priceLabel: 'From KSh 200',
      priceAmount: 200,
      categoryTag: 'Government',
    },
    {
      id: 'ecitizen',
      name: 'eCitizen Assistance',
      description: 'Good conduct, driving license renewal, birth certificates, and NTSA TIMS services.',
      priceLabel: 'From KSh 250',
      priceAmount: 250,
      categoryTag: 'Government',
    },
    {
      id: 'helb',
      name: 'HELB Application Assistance',
      description: 'First-time and subsequent student loan applications, guarantor forms, and portal support.',
      priceLabel: 'From KSh 250',
      priceAmount: 250,
      categoryTag: 'Education',
    },
    {
      id: 'passport',
      name: 'Passport Application Assistance',
      description: 'Online e-Passport form filling, document checklist review, and appointment booking.',
      priceLabel: 'From KSh 350',
      priceAmount: 350,
      categoryTag: 'Government',
    },
    {
      id: 'lamination',
      name: 'Lamination and Binding',
      description: 'Protective ID/certificate lamination and neat spiral binding for booklets and reports.',
      priceLabel: 'From KSh 50',
      priceAmount: 50,
      categoryTag: 'Finishing',
    },
    {
      id: 'internet',
      name: 'Internet and Computer Services',
      description: 'High-speed browsing, email setup, software help, and quiet workstation access.',
      priceLabel: 'KSh 2 / minute',
      priceAmount: 2,
      categoryTag: 'Access',
    },
    {
      id: 'other',
      name: 'Other Online Services',
      description: 'KUCCPS, SHA/NHIF, NSSF, TSC, and custom online registrations or research.',
      priceLabel: 'Quote on request',
      priceAmount: null,
      categoryTag: 'Custom',
    },
  ]);

  readonly requests = signal<CyberServiceRequest[]>([]);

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
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideCheckCircle,
  LucideFileText,
  LucideMessageCircle,
  LucideMonitor,
  LucideUpload,
} from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../core/config/business.config';
import { CyberService, CyberServiceRequest } from '../../core/services/cyber.service';

@Component({
  selector: 'app-cyber-services',
  imports: [
    ReactiveFormsModule,
    LucideMonitor,
    LucideFileText,
    LucideUpload,
    LucideCheckCircle,
    LucideMessageCircle,
  ],
  templateUrl: './cyber-services.html',
  styleUrl: './cyber-services.css',
})
export class CyberServices {
  private fb = inject(FormBuilder);
  private cyberService = inject(CyberService);

  readonly business = BUSINESS_CONFIG;
  readonly services = this.cyberService.services;
  readonly selectedFileName = signal<string | null>(null);
  readonly confirmedRequest = signal<CyberServiceRequest | null>(null);

  readonly requestForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.minLength(9)]],
    email: ['', [Validators.email]],
    serviceRequired: [this.services()[0]?.name ?? 'Printing and Photocopying', Validators.required],
    instructions: [''],
  });

  selectService(serviceName: string) {
    this.requestForm.patchValue({ serviceRequired: serviceName });
    document.getElementById('request-form')?.scrollIntoView({ behavior: 'smooth' });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.selectedFileName.set(file ? file.name : null);
  }

  onSubmit() {
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      return;
    }

    const formVal = this.requestForm.getRawValue();
    const created = this.cyberService.submitRequest({
      fullName: formVal.fullName,
      phone: formVal.phone,
      email: formVal.email,
      serviceRequired: formVal.serviceRequired,
      instructions: formVal.instructions,
      attachmentName: this.selectedFileName(),
    });

    this.confirmedRequest.set(created);
    this.requestForm.reset({
      serviceRequired: this.services()[0]?.name ?? 'Printing and Photocopying',
    });
    this.selectedFileName.set(null);
  }

  getWhatsappFollowUpUrl(ref: string, serviceName: string): string {
    const msg = encodeURIComponent(
      `Hello ${this.business.shortName}, I just submitted Cyber Service Request ${ref} for "${serviceName}".`
    );
    return `https://wa.me/${this.business.whatsappNumber}?text=${msg}`;
  }
}
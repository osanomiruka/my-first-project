import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideCheckCircle,
  LucideClock,
  LucideMail,
  LucideMapPin,
  LucideMessageCircle,
  LucidePhone,
} from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../core/config/business.config';

@Component({
  selector: 'app-contact',
  imports: [
    ReactiveFormsModule,
    LucidePhone,
    LucideMail,
    LucideMapPin,
    LucideClock,
    LucideMessageCircle,
    LucideCheckCircle,
  ],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  private fb = inject(FormBuilder);
  readonly business = BUSINESS_CONFIG;
  readonly submitted = signal(false);

  readonly contactForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.minLength(9)]],
    division: ['General Inquiry', Validators.required],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  get whatsappUrl(): string {
    return `https://wa.me/${this.business.whatsappNumber}?text=${encodeURIComponent(
      `Hello ${this.business.shortName}, I would like to get in touch.`
    )}`;
  }

  onSubmit() {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }
    this.submitted.set(true);
    this.contactForm.reset({ division: 'General Inquiry' });
  }
}
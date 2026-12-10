import { Component } from '@angular/core';
import { LucideMessageCircle } from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../../core/config/business.config';

@Component({
  selector: 'app-whatsapp-button',
  imports: [LucideMessageCircle],
  templateUrl: './whatsapp-button.html',
  styleUrl: './whatsapp-button.css',
})
export class WhatsappButton {
  readonly business = BUSINESS_CONFIG;

  get whatsappUrl(): string {
    const message = encodeURIComponent(
      `Hello ${this.business.shortName}, I would like to make an inquiry.`
    );
    return `https://wa.me/${this.business.whatsappNumber}?text=${message}`;
  }
}
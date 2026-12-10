import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideMail, LucideMapPin, LucidePhone } from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../../core/config/business.config';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, LucidePhone, LucideMail, LucideMapPin],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer {
  readonly business = BUSINESS_CONFIG;
  readonly currentYear = new Date().getFullYear();
}
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAward, LucideEye, LucideMonitor, LucideShoppingBag, LucideTarget } from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../core/config/business.config';

@Component({
  selector: 'app-about',
  imports: [RouterLink, LucideTarget, LucideEye, LucideAward, LucideMonitor, LucideShoppingBag],
  templateUrl: './about.html',
  styleUrl: './about.css',
})
export class About {
  readonly business = BUSINESS_CONFIG;

  readonly coreValues = [
    { title: 'Trust & Integrity', text: 'Confidential document handling and honest, transparent pricing.' },
    { title: 'Quality First', text: 'Modern computer services and healthy, farm-fresh poultry stock.' },
    { title: 'Speed & Convenience', text: 'Two everyday essentials under one reliable local roof.' },
    { title: 'Customer Care', text: 'Friendly guidance whether you need an eCitizen application or 100 chicks.' },
  ];
}
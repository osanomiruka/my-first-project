import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideClock,
  LucideMonitor,
  LucidePhone,
  LucideShieldCheck,
  LucideShoppingBag,
  LucideStar,
  LucideTruck,
} from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../core/config/business.config';

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    LucideMonitor,
    LucideShoppingBag,
    LucideArrowRight,
    LucideShieldCheck,
    LucideClock,
    LucideTruck,
    LucideStar,
    LucidePhone,
  ],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  readonly business = BUSINESS_CONFIG;

  readonly popularCyberServices = [
    {
      name: 'Printing & Photocopying',
      description: 'Crisp black-and-white or color printing, scanning, and lamination.',
      price: 'From KSh 10 / page',
    },
    {
      name: 'KRA & eCitizen Services',
      description: 'KRA PIN registration, nil/income tax returns, and eCitizen applications.',
      price: 'From KSh 200',
    },
    {
      name: 'CV & Job Applications',
      description: 'Professional CV formatting, cover letters, and online job submissions.',
      price: 'From KSh 300',
    },
    {
      name: 'HELB & Passport Help',
      description: 'Guided student loan applications and passport booking assistance.',
      price: 'From KSh 250',
    },
  ];

  readonly featuredPoultryProducts = [
    {
      name: 'Fresh Kienyeji Eggs (Tray of 30)',
      description: 'Farm-fresh, nutritious yellow-yolk eggs collected daily.',
      price: 450,
      badge: 'In Stock',
      image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=600&q=80',
    },
    {
      name: 'Day-Old Improved Kienyeji Chicks',
      description: 'Healthy, vaccinated chicks ideal for backyard or commercial farming.',
      price: 120,
      badge: 'In Stock',
      image: 'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=600&q=80',
    },
    {
      name: 'Broiler Chicken (Whole, Dressed)',
      description: 'Clean, tender, hygienically packed fresh chicken ready for cooking.',
      price: 650,
      badge: 'In Stock',
      image: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=600&q=80',
    },
  ];

  readonly testimonials = [
    {
      name: 'Grace M.',
      division: 'Cyber Café Customer',
      quote: 'They helped me file my KRA returns and format my CV in under 20 minutes. Very reliable!',
    },
    {
      name: 'Brian O.',
      division: 'Poultry Customer',
      quote: 'Ordered 50 day-old chicks and 4 trays of eggs—delivered on time and all chicks are thriving.',
    },
    {
      name: 'Faith K.',
      division: 'Cyber & Poultry Customer',
      quote: 'Love that I can print my documents and pick up fresh eggs at the same trusted shop.',
    },
  ];
}
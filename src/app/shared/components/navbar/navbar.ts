import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LucideMenu, LucideShoppingCart, LucideUser, LucideX } from '@lucide/angular';
import { BUSINESS_CONFIG } from '../../../core/config/business.config';
import { AuthService } from '../../../core/services/auth.service';
import { PoultryService } from '../../../core/services/poultry.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, LucideMenu, LucideX, LucideShoppingCart, LucideUser],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  private poultryService = inject(PoultryService);
  private auth = inject(AuthService);

  readonly business = BUSINESS_CONFIG;
  readonly cartCount = this.poultryService.cartCount;
  readonly isAdmin = this.auth.isAdmin;
  readonly isLoggedIn = this.auth.isLoggedIn;
  readonly mobileMenuOpen = signal(false);

  toggleMobileMenu() {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu() {
    this.mobileMenuOpen.set(false);
  }
}
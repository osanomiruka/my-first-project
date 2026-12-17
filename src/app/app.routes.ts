import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { About } from './pages/about/about';
import { Admin } from './pages/admin/admin';
import { Checkout } from './pages/checkout/checkout';
import { Contact } from './pages/contact/contact';
import { CyberServices } from './pages/cyber-services/cyber-services';
import { Home } from './pages/home/home';
import { Login } from './pages/login/login';
import { PoultryShop } from './pages/poultry-shop/poultry-shop';

export const routes: Routes = [
  { path: '', component: Home, title: 'Home | BytLab Digital & Poultry Hub' },
  { path: 'cyber-services', component: CyberServices, title: 'Cyber Services | BytLab Hub' },
  { path: 'poultry-shop', component: PoultryShop, title: 'Poultry Shop | BytLab Hub' },
  { path: 'checkout', component: Checkout, title: 'Checkout | BytLab Hub' },
  { path: 'about', component: About, title: 'About Us | BytLab Hub' },
  { path: 'contact', component: Contact, title: 'Contact Us | BytLab Hub' },
  { path: 'login', component: Login, title: 'Sign In | BytLab Hub' },
  { path: 'admin', component: Admin, canActivate: [adminGuard], title: 'Admin Dashboard | BytLab Hub' },
  { path: '**', redirectTo: '' },
];
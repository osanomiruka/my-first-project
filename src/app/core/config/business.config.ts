export interface BusinessConfig {
  brandName: string;
  shortName: string;
  tagline: string;
  subtitle: string;
  phoneDisplay: string;
  phoneRaw: string;
  whatsappNumber: string;
  email: string;
  location: string;
  googleMapsEmbedUrl: string;
  operatingHours: {
    weekdays: string;
    saturday: string;
    sunday: string;
  };
  socialLinks: {
    facebook: string;
    instagram: string;
    tiktok: string;
  };
}

export const BUSINESS_CONFIG: BusinessConfig = {
  brandName: 'Nexus Digital & Poultry Hub',
  shortName: 'Nexus Hub',
  tagline: 'KIFARANGA: CYBER: Your Trusted Partner in Digital Services and Quality Poultry Products.',
  subtitle: 'Bringing convenience, technology and farm-fresh products closer to you.',
  phoneDisplay: '+254 718871245',
  phoneRaw: '254718871245',
  whatsappNumber: '254718871245',
  email: 'ossadenn@gmail.com',
  location: 'Sengera Ekona, Omoringamu Kenyenya Road, Kisii County, Kenya',
  googleMapsEmbedUrl: 'https://maps.google.com/?q=Sengera,Kenya',
  operatingHours: {
    weekdays: 'Mon – Fri: 7:30 AM – 8:00 PM',
    saturday: 'Saturday: Closed for Sabbath',
    sunday: 'Sunday: 7:00 AM – 8:00 PM',
  },
  socialLinks: {
    facebook: 'https://web.facebook.com/osanomiruka.osano',
    instagram: 'https://www.instagram.com/osanomiruka.osano/',
    tiktok: 'https://www.tiktok.com/@osanodennis?lang=en',
  },
};
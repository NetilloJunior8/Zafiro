export type BrandTheme = 'grupo' | 'imperio-zafiro' | 'campestre-zafiro' | 'piscina-zafiro';

export type VenueSlug = 'imperio-zafiro' | 'campestre-zafiro' | 'piscina-zafiro';

export interface Venue {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  phone: string;
  whatsappUrl: string;
  instagramHandle: string;
  instagramUrl: string;
  mapsUrl: string;
  minCapacity: number;
  maxCapacity: number;
  areaType: string;
  themePrimary: string;
  themeAccent: string;
  themeSurface: string;
  logoUrl: string;
  heroImageUrl: string;
  features: string[];
}

export interface EventPackage {
  id: number;
  venueId: number;
  venueSlug: string;
  venueName: string;
  name: string;
  slug: string;
  category: string;
  badge: string | null;
  subtitle: string;
  basePrice: number;
  depositAmount: number;
  minGuests: number;
  maxGuests: number;
  durationHours: number;
  includes: string[];
  highlighted: boolean;
  active: boolean;
  displayOrder: number;
}

export interface PackageAddon {
  id: number;
  venueSlug: string | null;
  name: string;
  description: string;
  price: number;
  pricingType: 'FLAT' | 'PER_GUEST';
  category: string;
  active: boolean;
}

export interface GalleryItem {
  id: number;
  venueSlug: string;
  venueName: string;
  title: string;
  caption: string;
  eventType: string;
  imageUrl: string;
  featured: boolean;
  displayOrder: number;
}

export interface AvailabilityCheck {
  venueSlug: string;
  date: string;
  available: boolean;
  status: string;
  message: string;
}

export interface MonthAvailability {
  venueSlug: string;
  year: number;
  month: number;
  occupiedDates: string[];
}

export interface ChallengeResponse {
  challengeToken: string;
  powSalt: string;
  powDifficulty: number;
  minSubmitMs: number;
}

export interface CreateQuotePayload {
  venueSlug: string;
  packageId: number | null;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  eventType: string;
  eventDate: string;
  guestCount: number;
  addonIds: number[];
  notes?: string;
  website: string;
  challengeToken: string;
  powNonce: string;
}

export interface QuoteResponse {
  id: number;
  referenceCode: string;
  venueSlug: string;
  venueName: string;
  packageName: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  eventType: string;
  eventDate: string;
  guestCount: number;
  selectedAddonNames: string[];
  estimatedTotal: number;
  notes: string | null;
  status: 'NUEVA' | 'CONTACTADA' | 'CONFIRMADA' | 'CANCELADA';
  whatsappMessageUrl: string;
  createdAt: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  email: string;
  role: string;
  expiresInMs: number;
  storageProvider: string;
}

export interface AdminDashboard {
  totalVenues: number;
  activePackages: number;
  totalQuotes: number;
  newQuotes: number;
  confirmedQuotes: number;
  blockedSecurityEvents: number;
}

export interface AdminConfig {
  databaseMode: string;
  storageMode: string;
  supabaseConnected: boolean;
}

export interface AdminUserItem {
  id: number;
  email: string;
  username: string;
  role: 'ADMIN' | 'EDITOR';
  failedAttempts: number;
}

export interface UploadedMediaResponse {
  url: string;
  filename: string;
  storage: string;
  sizeBytes: number;
}

export interface BookedDateItem {
  id: number;
  venue: { id: number; slug: string; shortName: string };
  eventDate: string;
  status: string;
  note: string | null;
}

export interface SecurityEventItem {
  id: number;
  eventType: string;
  severity: string;
  ipHash: string;
  path: string;
  details: string;
  createdAt: string;
}

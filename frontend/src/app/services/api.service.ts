import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AdminConfig,
  AdminDashboard,
  AdminUserItem,
  AvailabilityCheck,
  BookedDateItem,
  ChallengeResponse,
  CreateQuotePayload,
  EventPackage,
  GalleryItem,
  LoginResponse,
  MonthAvailability,
  PackageAddon,
  QuoteResponse,
  SecurityEventItem,
  UploadedMediaResponse,
  Venue
} from '../models/zafiro.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1';

  getVenues(): Observable<Venue[]> {
    return this.http.get<Venue[]>(`${this.base}/venues`);
  }

  getPackages(venueSlug?: string): Observable<EventPackage[]> {
    let params = new HttpParams();
    if (venueSlug && venueSlug !== 'grupo') {
      params = params.set('venueSlug', venueSlug);
    }
    return this.http.get<EventPackage[]>(`${this.base}/packages`, { params });
  }

  getAddons(venueSlug?: string): Observable<PackageAddon[]> {
    let params = new HttpParams();
    if (venueSlug && venueSlug !== 'grupo') {
      params = params.set('venueSlug', venueSlug);
    }
    return this.http.get<PackageAddon[]>(`${this.base}/addons`, { params });
  }

  getGallery(venueSlug?: string): Observable<GalleryItem[]> {
    let params = new HttpParams();
    if (venueSlug && venueSlug !== 'grupo') {
      params = params.set('venueSlug', venueSlug);
    }
    return this.http.get<GalleryItem[]>(`${this.base}/gallery`, { params });
  }

  checkAvailability(venueSlug: string, date: string): Observable<AvailabilityCheck> {
    const params = new HttpParams().set('venueSlug', venueSlug).set('date', date);
    return this.http.get<AvailabilityCheck>(`${this.base}/availability/check`, { params });
  }

  getMonthAvailability(venueSlug: string, year: number, month: number): Observable<MonthAvailability> {
    const params = new HttpParams()
      .set('venueSlug', venueSlug)
      .set('year', String(year))
      .set('month', String(month));
    return this.http.get<MonthAvailability>(`${this.base}/availability`, { params });
  }

  getSecurityChallenge(): Observable<ChallengeResponse> {
    return this.http.get<ChallengeResponse>(`${this.base}/security/challenge`);
  }

  submitQuote(payload: CreateQuotePayload): Observable<QuoteResponse> {
    return this.http.post<QuoteResponse>(`${this.base}/quotes`, payload);
  }

  // Admin API (Email + Password JWT)
  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.base}/auth/login`, { email, password });
  }

  private authHeaders(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  getAdminConfig(token: string): Observable<AdminConfig> {
    return this.http.get<AdminConfig>(`${this.base}/admin/config`, {
      headers: this.authHeaders(token)
    });
  }

  getAdminDashboard(token: string): Observable<AdminDashboard> {
    return this.http.get<AdminDashboard>(`${this.base}/admin/dashboard`, {
      headers: this.authHeaders(token)
    });
  }

  getAdminVenues(token: string): Observable<Venue[]> {
    return this.http.get<Venue[]>(`${this.base}/admin/venues`, {
      headers: this.authHeaders(token)
    });
  }

  updateAdminVenue(token: string, id: number, payload: unknown): Observable<Venue> {
    return this.http.put<Venue>(`${this.base}/admin/venues/${id}`, payload, {
      headers: this.authHeaders(token)
    });
  }

  uploadAdminImage(token: string, file: File): Observable<UploadedMediaResponse> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<UploadedMediaResponse>(`${this.base}/admin/upload`, formData, {
      headers: this.authHeaders(token)
    });
  }

  getAdminUsers(token: string): Observable<AdminUserItem[]> {
    return this.http.get<AdminUserItem[]>(`${this.base}/admin/users`, {
      headers: this.authHeaders(token)
    });
  }

  createAdminUser(token: string, payload: { email: string; password: string; role: string }): Observable<AdminUserItem> {
    return this.http.post<AdminUserItem>(`${this.base}/admin/users`, payload, {
      headers: this.authHeaders(token)
    });
  }

  deleteAdminUser(token: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/users/${id}`, {
      headers: this.authHeaders(token)
    });
  }

  getAdminQuotes(token: string): Observable<QuoteResponse[]> {
    return this.http.get<QuoteResponse[]>(`${this.base}/admin/quotes`, {
      headers: this.authHeaders(token)
    });
  }

  updateQuoteStatus(token: string, id: number, status: QuoteResponse['status']): Observable<QuoteResponse> {
    return this.http.patch<QuoteResponse>(
      `${this.base}/admin/quotes/${id}/status`,
      { status },
      { headers: this.authHeaders(token) }
    );
  }

  getAdminPackages(token: string): Observable<EventPackage[]> {
    return this.http.get<EventPackage[]>(`${this.base}/admin/packages`, {
      headers: this.authHeaders(token)
    });
  }

  createAdminPackage(token: string, payload: unknown): Observable<EventPackage> {
    return this.http.post<EventPackage>(`${this.base}/admin/packages`, payload, {
      headers: this.authHeaders(token)
    });
  }

  updateAdminPackage(token: string, id: number, payload: unknown): Observable<EventPackage> {
    return this.http.put<EventPackage>(`${this.base}/admin/packages/${id}`, payload, {
      headers: this.authHeaders(token)
    });
  }

  deleteAdminPackage(token: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/packages/${id}`, {
      headers: this.authHeaders(token)
    });
  }

  getAdminDates(token: string): Observable<BookedDateItem[]> {
    return this.http.get<BookedDateItem[]>(`${this.base}/admin/dates`, {
      headers: this.authHeaders(token)
    });
  }

  addAdminDate(token: string, payload: { venueSlug: string; eventDate: string; status: string; note: string }): Observable<BookedDateItem> {
    return this.http.post<BookedDateItem>(`${this.base}/admin/dates`, payload, {
      headers: this.authHeaders(token)
    });
  }

  deleteAdminDate(token: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/dates/${id}`, {
      headers: this.authHeaders(token)
    });
  }

  getSecurityEvents(token: string): Observable<SecurityEventItem[]> {
    return this.http.get<SecurityEventItem[]>(`${this.base}/admin/security-events`, {
      headers: this.authHeaders(token)
    });
  }

  getAdminAddons(token: string): Observable<PackageAddon[]> {
    return this.http.get<PackageAddon[]>(`${this.base}/admin/addons`, {
      headers: this.authHeaders(token)
    });
  }

  createAdminAddon(token: string, payload: unknown): Observable<PackageAddon> {
    return this.http.post<PackageAddon>(`${this.base}/admin/addons`, payload, {
      headers: this.authHeaders(token)
    });
  }

  updateAdminAddon(token: string, id: number, payload: unknown): Observable<PackageAddon> {
    return this.http.put<PackageAddon>(`${this.base}/admin/addons/${id}`, payload, {
      headers: this.authHeaders(token)
    });
  }

  deleteAdminAddon(token: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/addons/${id}`, {
      headers: this.authHeaders(token)
    });
  }

  getAdminGallery(token: string): Observable<GalleryItem[]> {
    return this.http.get<GalleryItem[]>(`${this.base}/admin/gallery`, {
      headers: this.authHeaders(token)
    });
  }

  createAdminGalleryItem(token: string, payload: unknown): Observable<GalleryItem> {
    return this.http.post<GalleryItem>(`${this.base}/admin/gallery`, payload, {
      headers: this.authHeaders(token)
    });
  }

  updateAdminGalleryItem(token: string, id: number, payload: unknown): Observable<GalleryItem> {
    return this.http.put<GalleryItem>(`${this.base}/admin/gallery/${id}`, payload, {
      headers: this.authHeaders(token)
    });
  }

  deleteAdminGalleryItem(token: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/gallery/${id}`, {
      headers: this.authHeaders(token)
    });
  }
}

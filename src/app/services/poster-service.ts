import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

/** Looks up movie posters and caches successful results in browser storage. */
@Injectable({
  providedIn: 'root',
})
export class PosterService {
  /** @description HTTP client used to query the poster provider. */
  private http = inject(HttpClient);
  /** @description API key used for poster lookups. */
  private apiKey = '6762a8a9';
  /** @description Poster provider endpoint. */
  private baseUrl = 'https://www.omdbapi.com/';
  /** @description Browser storage key used for the poster cache. */
  private storageKey = 'stream_ledger_posters';
  /** @description In-memory poster cache indexed by normalized title and year. */
  private cache = new Map<string, string>(this.loadStoredCache());

  /**
   * Restores cached poster URLs from local storage.
   * @returns Stored cache entries, or an empty list if storage is unavailable or invalid.
   */
  private loadStoredCache(): [string, string][] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  /** Persists the current in-memory cache to local storage. */
  private saveStoredCache(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify([...this.cache.entries()]));
    } catch {}
  }

  /**
   * Retrieves a poster URL, using cached data when possible.
   * @param title Movie title to look up.
   * @param year Release year used to refine the lookup.
   * @returns Observable containing the poster URL, or null when none is available.
   */
  getPosterUrl(title: string, year: number): Observable<string | null> {
    if (!title) {
      return of(null);
    }

    const cacheKey = `${title.trim().toLowerCase()}_${year ?? ''}`;
    if (this.cache.has(cacheKey)) {
      return of(this.cache.get(cacheKey) ?? null);
    }

    let url = `${this.baseUrl}?apikey=${this.apiKey}&t=${encodeURIComponent(title.trim())}`;
    if (year) {
      url += `&y=${year}`;
    }

    return this.http.get<any>(url).pipe(
      map((response) =>
        response?.Response === 'True' && response?.Poster && response.Poster !== 'N/A'
          ? response.Poster
          : null,
      ),
      tap((posterUrl) => {
        if (posterUrl) {
          this.cache.set(cacheKey, posterUrl);
          this.saveStoredCache();
        }
      }),
      catchError(() => of(null)),
    );
  }
}

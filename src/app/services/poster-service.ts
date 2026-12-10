import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class PosterService {
  private http = inject(HttpClient);
  private apiKey = '6762a8a9';
  private baseUrl = 'https://www.omdbapi.com/';
  private cache = new Map<string, string | null>();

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
      map((res) =>
        res?.Response === 'True' && res?.Poster && res.Poster !== 'N/A' ? res.Poster : null,
      ),
      tap((posterUrl) => this.cache.set(cacheKey, posterUrl)),
      catchError(() => of(null)),
    );
  }
}

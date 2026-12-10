import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MovieService } from '../../services/movie-service';
import { parseApiError } from '../../utils/api-error';
import { AuthService } from '../../services/auth-service';

/** Renders global navigation, title search, and authentication controls. */
@Component({
  imports: [CommonModule, FormsModule, RouterModule, RouterLink],
  selector: 'app-navigation',
  styleUrl: './navigation.css',
  templateUrl: './navigation.html',
})
export class Navigation {
  /** @description Search text entered in the navigation bar. */
  searchQuery = signal<string>('');
  /** @description Movies returned by the latest title search. */
  searchResults = signal<any[]>([]);
  /** @description Whether a title search request is in progress. */
  searching = signal<boolean>(false);
  /** @description Search error or empty-result message. */
  searchError = signal<string>('');
  /** @description Whether the search results dropdown is visible. */
  dropdownOpen = signal<boolean>(false);

  /** @description Service used to search movies by title. */
  private movieService = inject(MovieService);
  /** @description Router used to navigate to a selected movie. */
  private router = inject(Router);
  /** @description Navigation element used to detect outside clicks. */
  private elementRef = inject(ElementRef);
  /** @description Authentication state used by navigation controls. */
  authService = inject(AuthService);

  /** Logs out the current user and navigates to the home page. */
  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/']);
    });
  }

  /**
   * Updates the search input and clears results for blank text.
   * @param value Current search input value.
   */
  onSearchInput(value: string): void {
    this.searchQuery.set(value);
    if (!value.trim()) {
      this.clearSearch();
    }
  }

  /**
   * Searches for a movie title and opens the results dropdown.
   * @param event Search form submission event.
   */
  onSearchSubmit(event: Event): void {
    event.preventDefault();
    const trimmed = this.searchQuery().trim();
    if (!trimmed) {
      return;
    }

    this.searching.set(true);
    this.searchError.set('');
    this.dropdownOpen.set(true);

    this.movieService.getMovieByTitle(trimmed).subscribe({
      next: (response: any) => {
        this.searching.set(false);
        const results = Array.isArray(response)
          ? response
          : response?.results || (response?._id ? [response] : []);

        this.searchResults.set(results);
        if (results.length === 0) {
          this.searchError.set('No matching movies found.');
        }
      },
      error: (err: HttpErrorResponse) => {
        this.searching.set(false);
        this.searchResults.set([]);
        if (err.status === 404) {
          this.searchError.set('No matching movies found.');
        } else {
          this.searchError.set(parseApiError(err).message);
        }
      },
    });
  }

  /** Clears search text, results, errors, and dropdown state. */
  clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set([]);
    this.searchError.set('');
    this.searching.set(false);
    this.dropdownOpen.set(false);
  }

  /**
   * Extracts a movie identifier from supported API response shapes.
   * @param movie Movie record to inspect.
   * @returns The movie identifier, or an empty string when unavailable.
   */
  getMovieId(movie: any): string {
    if (!movie) return '';
    if (typeof movie._id === 'string') return movie._id;
    if (movie._id?.$oid) return movie._id.$oid;
    return movie.id || '';
  }

  /**
   * Clears search state and navigates to the selected movie when it has an ID.
   * @param movie Selected movie record.
   */
  selectMovie(movie: any): void {
    const id = this.getMovieId(movie);
    this.clearSearch();
    if (id) {
      this.router.navigate(['/movies', id]);
    }
  }

  /**
   * Closes the results dropdown when a click occurs outside navigation.
   * @param event Document click event.
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.dropdownOpen.set(false);
    }
  }
}

import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MovieService } from '../../services/movie-service';
import { parseApiError } from '../../utils/api-error';
import { AuthService } from '../../services/auth-service';

@Component({
  imports: [CommonModule, FormsModule, RouterModule, RouterLink],
  selector: 'app-navigation',
  styleUrl: './navigation.css',
  templateUrl: './navigation.html',
})
export class Navigation {
  searchQuery = signal<string>('');
  searchResults = signal<any[]>([]);
  searching = signal<boolean>(false);
  searchError = signal<string>('');
  dropdownOpen = signal<boolean>(false);

  private movieService = inject(MovieService);
  private router = inject(Router);
  private elementRef = inject(ElementRef);
  authService = inject(AuthService);

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/']);
    });
  }

  onSearchInput(value: string): void {
    this.searchQuery.set(value);
    if (!value.trim()) {
      this.clearSearch();
    }
  }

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


  clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set([]);
    this.searchError.set('');
    this.searching.set(false);
    this.dropdownOpen.set(false);
  }

  getMovieId(movie: any): string {
    if (!movie) return '';
    if (typeof movie._id === 'string') return movie._id;
    if (movie._id?.$oid) return movie._id.$oid;
    return movie.id || '';
  }

  selectMovie(movie: any): void {
    const id = this.getMovieId(movie);
    this.clearSearch();
    if (id) {
      this.router.navigate(['/movies', id]);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.dropdownOpen.set(false);
    }
  }
}

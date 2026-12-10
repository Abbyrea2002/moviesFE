import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MovieService } from '../../services/movie-service';
import { PosterService } from '../../services/poster-service';
import { parseApiError } from '../../utils/api-error';

/** Data displayed for one titled collection on the home page. */
interface MovieRow {
  /** @description Heading displayed above the row. */
  title: string;
  /** @description Supporting text displayed with the heading. */
  subtitle: string;
  /** @description Movies displayed in the row. */
  movies: any[];
}

/** Displays featured titles and curated movie collections on the home page. */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  providers: [PosterService],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  /** @description Movie collections rendered on the home page. */
  rows = signal<MovieRow[]>([]);
  /** @description Leading popular movie displayed in the featured area. */
  featuredMovie = signal<any | null>(null);
  /** @description Whether home-page collections are being loaded. */
  loading = signal<boolean>(true);
  /** @description Error message from the most recent collection request. */
  errorMessage = signal<string>('');

  /** @description Service used to load movie collections. */
  private movieService = inject(MovieService);
  /** @description Service used to resolve poster images. */
  private posterService = inject(PosterService);
  /** @description Change detector notified when poster URLs are attached. */
  private changeDetector = inject(ChangeDetectorRef);

  /** Loads home-page movie collections when the component initializes. */
  ngOnInit(): void {
    this.loadHomeRows();
  }

  /**
   * Normalizes supported API response shapes into a movie list.
   * @param response Response from a movie-list endpoint.
   * @returns Movies found in the response.
   */
  private extractMovies(response: any): any[] {
    if (Array.isArray(response)) {
      return response;
    }
    return response?.movies || response?.results || [];
  }

  /**
   * Loads and attaches poster URLs to movies that do not already have one.
   * @param movies Movies to enrich with poster URLs.
   */
  private attachPosters(movies: any[]): void {
    movies.forEach((movie) => {
      if (movie.posterUrl) {
        return;
      }
      this.posterService.getPosterUrl(movie.title, movie.release_year).subscribe({
        next: (url) => {
          if (url) {
            movie.posterUrl = url;
            this.rows.update((r) => [...r]);
            if (this.featuredMovie()?._id === movie._id) {
              this.featuredMovie.set({ ...movie });
            }
          }
        },
      });
    });
  }

  /** Loads the featured movie and available home-page collections. */
  loadHomeRows(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    forkJoin({
      popular: this.movieService.getPopularMovies(1),
      newest: this.movieService.getMoviesDescending(1),
      family: this.movieService.searchMovies(1, '', 'Family'),
      horror: this.movieService.searchMovies(1, '', 'Horror'),
      sciFi: this.movieService.searchMovies(1, '', 'Science Fiction'),
      action: this.movieService.searchMovies(1, '', 'Action'),
    }).subscribe({
      next: (response) => {
        const popularMovies = this.extractMovies(response.popular);
        const newestMovies = this.extractMovies(response.newest);
        const familyMovies = this.extractMovies(response.family);
        const horrorMovies = this.extractMovies(response.horror);
        const sciFiMovies = this.extractMovies(response.sciFi);
        const actionMovies = this.extractMovies(response.action);

        const builtRows: MovieRow[] = [
          {
            title: 'Most Popular',
            subtitle: 'Trending titles across Stream Ledger',
            movies: popularMovies,
          },
          {
            title: 'Newest Releases',
            subtitle: 'Sorted from newest to oldest',
            movies: newestMovies,
          },
          {
            title: 'Family Favourites',
            subtitle: 'Great picks for all ages',
            movies: familyMovies,
          },
          {
            title: 'Horror',
            subtitle: 'Thrills, chills & late-night scares',
            movies: horrorMovies,
          },
          {
            title: 'Sci-Fi Spotlight',
            subtitle: 'Future worlds & space epics',
            movies: sciFiMovies,
          },
          {
            title: 'Action & Adventure',
            subtitle: 'High-energy picks',
            movies: actionMovies,
          },
        ].filter((row) => row.movies.length > 0);

        builtRows.forEach((row) => this.attachPosters(row.movies));

        if (popularMovies.length > 0) {
          this.featuredMovie.set(popularMovies[0]);
        }

        this.rows.set(builtRows);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(parseApiError(err).message);
      },
    });
  }

  /** Clears the home-page error message. */
  clearError(): void {
    this.errorMessage.set('');
  }

  /**
   * Scrolls a horizontal movie row in the requested direction.
   * @param container Scrollable row element.
   * @param direction Direction in which to scroll.
   */
  scrollRow(container: HTMLElement, direction: 'left' | 'right'): void {
    const distance = direction === 'left' ? -560 : 560;
    container.scrollBy({ left: distance, behavior: 'smooth' });
  }
}

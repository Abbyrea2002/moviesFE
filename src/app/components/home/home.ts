import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MovieService } from '../../services/movie-service';
import { PosterService } from '../../services/poster-service';
import { parseApiError } from '../../utils/api-error';

interface MovieRow {
  title: string;
  subtitle: string;
  movies: any[];
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  providers: [PosterService],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  rows = signal<MovieRow[]>([]);
  featuredMovie = signal<any | null>(null);
  loading = signal<boolean>(true);
  errorMessage = signal<string>('');

  private movieService = inject(MovieService);
  private posterService = inject(PosterService);
  private changeDetector = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.loadHomeRows();
  }

  private extractMovies(response: any): any[] {
    if (Array.isArray(response)) {
      return response;
    }
    return response?.movies || response?.results || [];
  }

  private attachPosters(movies: any[]): void {
    movies.forEach((movie) => {
      if (movie.posterUrl) {
        return;
      }
      this.posterService.getPosterUrl(movie.title, movie.release_year).subscribe({
        next: (url) => {
          movie.posterUrl = url;
          this.changeDetector.markForCheck();
        },
        error: () => {
          movie.posterUrl = '';
        },
      });
    });
  }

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
      next: (res) => {
        const popularMovies = this.extractMovies(res.popular);
        const newestMovies = this.extractMovies(res.newest);
        const familyMovies = this.extractMovies(res.family);
        const horrorMovies = this.extractMovies(res.horror);
        const sciFiMovies = this.extractMovies(res.sciFi);
        const actionMovies = this.extractMovies(res.action);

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

  clearError(): void {
    this.errorMessage.set('');
  }

  scrollRow(container: HTMLElement, direction: 'left' | 'right'): void {
    const distance = direction === 'left' ? -560 : 560;
    container.scrollBy({ left: distance, behavior: 'smooth' });
  }
}

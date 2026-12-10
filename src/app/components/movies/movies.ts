import { ChangeDetectorRef, Component, signal } from '@angular/core';
import { MovieService } from '../../services/movie-service';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { formatRuntime } from '../../utils/format-runtime';
import { PosterService } from '../../services/poster-service';
import { MovieForm } from '../movie-form/movie-form';
import { AuthService } from '../../services/auth-service';

/** Displays, searches, filters, and paginates the movie directory. */
@Component({
  imports: [FormsModule, RouterModule, MovieForm],
  providers: [MovieService, PosterService],
  selector: 'app-movies',
  styleUrl: './movies.css',
  templateUrl: './movies.html',
})
export class Movies {
  /** @description Runtime formatter exposed to the movie list template. */
  readonly formatRuntime = formatRuntime;

  /** @description Movies currently shown in the directory. */
  movie_list: any[] = [];
  /** @description Current one-based page number. */
  page: number = 1;
  /** @description Total pages available for the active query. */
  totalPages: number = 1;
  /** @description Total number of movies matching the active query. */
  totalItems: number = 0;

  /** @description Active directory mode such as all, search, or popular. */
  activeMode: string = 'all';
  /** @description Text entered for movie search. */
  searchQuery: string = '';
  /** @description Selected genre filter. */
  selectedGenre: string = '';
  /** @description Genres available in the filter menu. */
  genres: string[] = [
    'Action',
    'Adventure',
    'Fantasy',
    'Comedy',
    'Drama',
    'Horror',
    'Romance',
    'Science Fiction',
    'Thriller',
    'Crime',
    'Western',
    'Family',
    'Animation',
    'War',
    'Mystery',
    'History',
  ];

  /**
   * Creates the movie directory component.
   * @param movieService Service used to retrieve movies.
   * @param posterService Service used to retrieve poster URLs.
   * @param changeDetector Change detector notified after asynchronous poster updates.
   * @param authService Authentication state used by administrative controls.
   */
  constructor(
    protected movieService: MovieService,
    private posterService: PosterService,
    private changeDetector: ChangeDetectorRef,
    protected authService: AuthService,
  ) {}

  /** Restores the saved page and loads the active movie list. */
  ngOnInit(): void {
    if (sessionStorage['page']) {
      this.page = Number(sessionStorage['page']);
    }
    this.loadMovies();
  }

  /** Loads movies for the current mode, page, and search filters. */
  loadMovies(): void {
    sessionStorage['page'] = this.page;
    let request;

    switch (this.activeMode) {
      case 'search':
        request = this.movieService.searchMovies(this.page, this.searchQuery, this.selectedGenre);
        break;
      case 'popular':
        request = this.movieService.getPopularMovies(this.page);
        break;
      case 'descending':
        request = this.movieService.getMoviesDescending(this.page);
        break;
      case 'ascending':
        request = this.movieService.getMoviesAscending(this.page);
        break;
      case 'has-reviews':
        request = this.movieService.getMoviesWithReviews(this.page);
        break;
      default:
        request = this.movieService.getMovies(this.page);
        break;
    }

    request.subscribe((response: any) => {
      if (Array.isArray(response)) {
        this.movie_list = response;
      } else {
        this.movie_list = response.results || [];
        this.totalItems = response.total_items;
        this.totalPages = response.total_pages || 1;
      }

      this.movie_list.forEach((movie) => {
        this.posterService.getPosterUrl(movie.title, movie.release_year).subscribe((url) => {
          movie.posterUrl = url;
          this.changeDetector.markForCheck();
        });
      });

      this.changeDetector.markForCheck();
    });
  }

  /** Whether the add-movie form is currently visible. */
  isAdding = signal(false);

  /** Closes the add form and reloads the movie list after a successful save. */
  onMovieAdded() {
    this.isAdding.set(false);
    this.loadMovies();
  }

  /** Applies the current search and genre filters, or resets to all movies. */
  applySearchAndFilter(): void {
    if (!this.searchQuery.trim() && !this.selectedGenre.trim()) {
      this.setMode('all');
      return;
    }
    this.activeMode = 'search';
    this.page = 1;
    this.loadMovies();
  }

  /**
   * Selects a movie-list mode and loads its first page.
   * @param mode List mode to activate.
   */
  setMode(mode: string): void {
    this.activeMode = mode;
    if (mode !== 'search') {
      this.searchQuery = '';
      this.selectedGenre = '';
    }
    this.page = 1;
    this.loadMovies();
  }

  /** Moves to the previous page when one is available. */
  previousPage(): void {
    if (this.page > 1) {
      this.page = this.page - 1;
      this.loadMovies();
    }
  }

  /** Moves to the next page and smoothly scrolls to the top. */
  nextPage(): void {
    if (this.page < this.totalPages) {
      this.page = this.page + 1;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      this.loadMovies();
    }
  }
}

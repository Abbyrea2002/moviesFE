import { ChangeDetectorRef, Component } from '@angular/core';
import { MovieService } from '../../services/movie-service';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { formatRuntime } from '../../utils/format-runtime';

@Component({
  imports: [FormsModule, RouterModule],
  providers: [MovieService],
  selector: 'app-movies',
  styleUrl: './movies.css',
  templateUrl: './movies.html',
})
export class Movies {
  readonly formatRuntime = formatRuntime;
  
  movie_list: any[] = [];
  page: number = 1;
  totalPages: number = 1;
  totalItems: number = 0;

  activeMode: string = 'all';
  searchQuery: string = '';
  selectedGenre: string = '';
  genres: string[] = [
    'Action', 'Adventure', 'Fantasy', 'Comedy', 'Drama', 'Horror', 'Romance', 'Science Fiction', 'Thriller', 'crime', 'Western', 'Family', 'Animation', 'War', 'Mysetry', 'History'
  ];

  constructor(
    protected movieService: MovieService,
    private changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (sessionStorage['page']) {
      this.page = Number(sessionStorage['page']);
    }
    this.loadMovies();
  }

  loadMovies(): void {
    sessionStorage['page'] = this.page;
    let request;

    switch (this.activeMode) {
      case 'search':
        request = this.movieService.searchMovies(
          this.page,
          this.searchQuery,
          this.selectedGenre
        );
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
        this.movie_list = response.results;
        this.totalItems = response.total_items;
        this.totalPages =
          response.total_pages || 1;
      }
      this.changeDetector.markForCheck();
    });
  }

  applySearchAndFilter(): void {
    if (!this.searchQuery.trim() && !this.selectedGenre.trim()) {
      this.setMode('all');
      return;
    }
    this.activeMode = 'search';
    this.page = 1;
    this.loadMovies();
  }

  setMode(mode: string): void {
    this.activeMode = mode;
    if (mode !== 'search') {
      this.searchQuery = '';
      this.selectedGenre = '';
    }
    this.page = 1;
    this.loadMovies();
  }

  previousPage(): void {
    if (this.page > 1) {
      this.page = this.page - 1;
      this.loadMovies();
    }
  }

  nextPage(): void {
    if (this.page < this.totalPages) {
      this.page = this.page + 1;
      this.loadMovies();
    }
  }
}



import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MovieService } from '../../services/movie-service';
import { PosterService } from '../../services/poster-service';
import { formatRuntime } from '../../utils/format-runtime';
import { Reviews } from '../reviews/reviews';
import { MovieForm } from '../movie-form/movie-form';
import { parseApiError } from '../../utils/api-error';
import { AuthService } from '../../services/auth-service';

/** Displays movie details, related titles, reviews, and administrative actions. */
@Component({
  imports: [CommonModule, Reviews, RouterLink, MovieForm],
  providers: [MovieService, PosterService],
  selector: 'app-movie',
  styleUrl: './movie.css',
  templateUrl: './movie.html',
})
export class Movie {
  /** @description Movie record currently displayed by the detail view. */
  movie_list = signal<any[]>([]);
  /** @description Poster image URL for the selected movie. */
  posterUrl = signal<string>('');
  /** @description Related movies sharing the selected movie's primary genre. */
  similar_movies = signal<any[]>([]);
  /** @description Whether the movie form is currently in edit mode. */
  isEditing = signal(false);
  /** @description Whether the delete confirmation prompt is visible. */
  confirmingDelete = signal(false);
  /** @description Feedback message for movie write actions. */
  actionMessage = signal('');
  /** @description Whether the current action feedback represents success. */
  actionSuccess = signal(false);

  /** @description Service used to retrieve and mutate movie records. */
  private movieService = inject(MovieService);
  /** @description Route providing the selected movie identifier. */
  private route = inject(ActivatedRoute);
  /** @description Router used after a successful deletion. */
  private router = inject(Router);
  /** @description Service used to resolve poster images. */
  private posterService = inject(PosterService);
  /** @description Authentication state used to gate administrative controls. */
  protected authService = inject(AuthService);
  /** @description Runtime formatting helper exposed to the template. */
  readonly formatRuntime = formatRuntime;
  /** @description Timer used to hide transient action feedback. */
  private messageTimeout: any;

  /** Subscribes to route changes and loads the selected movie. */
  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.isEditing.set(false);
        this.confirmingDelete.set(false);
        this.clearActionMessage();
        this.similar_movies.set([]);
        this.loadMovie(id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  /**
   * Loads the movie details and its poster.
   * @param id Movie identifier; defaults to the identifier in the active route.
   */
  loadMovie(id: string | null = this.route.snapshot.paramMap.get('id')) {
    if (!id) return;

    this.movieService.getMovieById(id).subscribe((response: any) => {
      this.movie_list.set([response]);
      this.posterUrl.set('');

      this.posterService.getPosterUrl(response.title, response.release_year).subscribe((url) => {
        if (url) {
          this.posterUrl.set(url);
        }
      });

      if (response.genres?.length) {
        this.loadSimilarMovies(response);
      }
    });
  }

  /**
   * Loads movies sharing the selected movie's primary genre.
   * @param currentMovie Movie whose genre is used to find similar titles.
   */
  loadSimilarMovies(currentMovie: any) {
    const mainGenre = currentMovie.genres[0];

    this.movieService.searchMovies(1, '', mainGenre).subscribe((response: any) => {
      const movies = response.results || [];
      const filtered = movies.filter((m: any) => m._id !== currentMovie._id).slice(0, 4);

      this.similar_movies.set(filtered);

      filtered.forEach((movie: any) => {
        this.posterService.getPosterUrl(movie.title, movie.release_year).subscribe((url) => {
          if (url) {
            movie.posterUrl = url;
            this.similar_movies.set([...this.similar_movies()]);
          }
        });
      });
    });
  }

  /**
   * Deletes a movie, displays the result, and returns to the movie directory.
   * @param id Identifier of the movie to delete.
   */
  deleteMovie(id: string) {
    this.confirmingDelete.set(false);
    this.clearActionMessage();

    this.movieService.deleteMovie(id).subscribe({
      next: () => {
        this.showActionMessage('Movie deleted successfully.', true, 1200);
        setTimeout(() => {
          this.router.navigate(['/movies']);
        }, 1200);
      },
      error: (err) => {
        const parsed = parseApiError(err);
        this.showActionMessage(parsed.message);
      },
    });
  }

  /**
   * Displays action feedback and optionally hides it after a delay.
   * @param msg Message to show.
   * @param isSuccess Whether the message represents a successful action.
   * @param autoHideMs Delay before clearing the message; zero keeps it visible.
   */
  private showActionMessage(msg: string, isSuccess = false, autoHideMs = 5000) {
    clearTimeout(this.messageTimeout);
    this.actionSuccess.set(isSuccess);
    this.actionMessage.set(msg);

    if (autoHideMs > 0) {
      this.messageTimeout = setTimeout(() => {
        this.actionMessage.set('');
      }, autoHideMs);
    }
  }

  /** Clears the action message and cancels its pending hide timer. */
  clearActionMessage() {
    clearTimeout(this.messageTimeout);
    this.actionMessage.set('');
  }

  /** Closes the editor and reloads the movie after a successful save. */
  onMovieSaved() {
    this.isEditing.set(false);
    this.loadMovie();
  }
}

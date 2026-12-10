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

@Component({
  imports: [CommonModule, Reviews, RouterLink, MovieForm],
  providers: [MovieService, PosterService],
  selector: 'app-movie',
  styleUrl: './movie.css',
  templateUrl: './movie.html',
})
export class Movie {
  movie_list = signal<any[]>([]);
  posterUrl = signal<string>('');
  similar_movies = signal<any[]>([]);
  isEditing = signal(false);
  confirmingDelete = signal(false);
  actionMessage = signal('');
  actionSuccess = signal(false);

  private movieService = inject(MovieService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private posterService = inject(PosterService);
  private authService = inject(AuthService);
  readonly formatRuntime = formatRuntime;
  private messageTimeout: any;

  ngOnInit() {
    this.loadMovie();
  }

  loadMovie() {
    const id = this.route.snapshot.paramMap.get('id');
    this.movieService.getMovieById(id).subscribe((response: any) => {
      this.movie_list.set([response]);
      this.posterUrl.set('');

      this.posterService.getPosterUrl(response.title, response.release_year)
        .subscribe((url) => {
          if (url) {
            this.posterUrl.set(url);
          }
        });

      if (response.genres?.length) {
        this.loadSimilarMovies(response);
      }
    });
  }

  loadSimilarMovies(currentMovie: any) {
    const mainGenre = currentMovie.genres[0];

    this.movieService.searchMovies(1, '', mainGenre).subscribe((response: any) => {
      const movies = response.results || [];
      const filtered = movies
        .filter((m: any) => m._id !== currentMovie._id)
        .slice(0, 4);

      this.similar_movies.set(filtered);

      filtered.forEach((movie: any) => {
        this.posterService.getPosterUrl(movie.title, movie.release_year)
          .subscribe((url) => {
            if (url) {
              movie.posterUrl = url;
              this.similar_movies.set([...this.similar_movies()]);
            }
          });
      });
    });
  }

 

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
      }
    });
  }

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

  clearActionMessage() {
    clearTimeout(this.messageTimeout);
    this.actionMessage.set('');
  }
  

  onMovieSaved() {
    this.isEditing.set(false);
    this.loadMovie();
  }
}
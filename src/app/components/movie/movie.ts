import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MovieService } from '../../services/movie-service';
import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { formatRuntime } from '../../utils/format-runtime';
import { Reviews } from '../reviews/reviews';
import { PosterService } from '../../services/poster-service';
import { RouterLink } from '@angular/router';

@Component({
  imports: [CommonModule, Reviews, RouterLink],
  providers: [MovieService, PosterService],
  selector: 'app-movie',
  styleUrl: './movie.css',
  templateUrl: './movie.html',
})
export class Movie {
  movie_list = signal<any[]>([]);
  posterUrl = signal<string>('');
  similar_movies = signal<any[]>([]);


  private movieService = inject(MovieService);
  private route = inject(ActivatedRoute);
  private posterService = inject(PosterService);
  readonly formatRuntime = formatRuntime;

ngOnInit() {
  this.movieService.getMovieById(this.route.snapshot.paramMap.get('id'))
    .subscribe((response: any) => {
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
}

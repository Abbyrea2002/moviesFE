import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MovieService } from '../../services/movie-service';
import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { formatRuntime } from '../../utils/format-runtime';
import { Reviews } from '../reviews/reviews';

@Component({
  imports: [CommonModule, Reviews],
  providers: [MovieService],
  selector: 'app-movie',
  styleUrl: './movie.css',
  templateUrl: './movie.html',
})
export class Movie {
  movie_list = signal<any[]>([]);

  private movieService = inject(MovieService);
  private route = inject(ActivatedRoute);
  readonly formatRuntime = formatRuntime;

  ngOnInit(){
  this.movieService.getMovieById(this.route.snapshot.paramMap.get('id'))
  .subscribe((response: any) => {
    this.movie_list.set([response]);
  });
}

}

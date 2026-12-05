import { Component } from '@angular/core';
import { MovieService } from '../../services/movie-service';

@Component({
  imports: [],
  providers: [MovieService],
  selector: 'app-movies',
  styleUrl: './movies.css',
  templateUrl: './movies.html',
})
export class Movies {
  
  movie_list: any[] = [];
  page: number = 1;
  totalPages: number = 1;
  totalItems: number = 0;

  activeMode: string = 'all';
  searchQuery: string = '';
  selectedFenre: string = '';
  genres: string[] = [
    ''
  ]
}

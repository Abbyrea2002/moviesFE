import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { API_HOST } from '../utils/constants';

@Injectable({
  providedIn: 'root'
})
export class MovieService {
  private baserUrl = API_HOST + '/api/v1.0/movies';
  pageSize: number = 10;
  constructor(private http: HttpClient) {}

  getMovies(page: number) {
    return this.http.get<any>(this.baserUrl + '?page_num=' + page + '&per_page=' + this.pageSize);
  }

  getMovieById(id: any) {
    return this.http.get<any>(this.baserUrl + '/' + id);
  }

  searchMovies(page: number, keyword: string, genre: string) {
    let url = this.baserUrl + '/search?page_num=' + page + '&per_page=' + this.pageSize;

    if (keyword && keyword.trim() !== '') {
      url += '&keyword=' + keyword.trim();
    }

    if (genre && genre.trim() !== '') {
      url += '&genre=' + genre.trim();
    }

    return this.http.get<any>(url);
  }

  getMoviesDescending(page: number) {
    return this.http.get<any>(
      this.baserUrl + '/descending?page_num=' + page + '&per_page=' + this.pageSize
    );
  }

  getMoviesAscending(page: number) {
    return this.http.get<any>(
      this.baserUrl + '/ascending?page_num=' + page + '&per_page=' + this.pageSize
    );
  }

  getPopularMovies(page: number) {
    return this.http.get<any>(
      this.baserUrl + '/popular?page_num=' + page + '&per_page=' + this.pageSize
    );
  }

  getMoviesWithReviews(page: number) {
    return this.http.get<any>(
      this.baserUrl + '/has-reviews?page_num=' + page + '&per_page=' + this.pageSize
    );
  }

  getMovieByTitle(title: string) {
    return this.http.get<any>(this.baserUrl + '/title?title=' + title.trim());
  }

  addMovie(movieData: any) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token
    });

    return this.http.post<any>(this.baserUrl, movieData, { headers: headers });
  }

  editMovie(id: string, movieData: any) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token
    });

    return this.http.patch<any>(this.baserUrl + '/' + id, movieData, { headers: headers });
  }

  deleteMovie(id: string) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token
    });

    return this.http.delete<any>(this.baserUrl + '/' + id, { headers: headers });
  }
}

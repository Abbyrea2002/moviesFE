import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { API_HOST } from '../utils/constants';

/** HTTP client for movie listing, lookup, search, and administration. */
@Injectable({
  providedIn: 'root',
})
export class MovieService {
  /** @description Base URL for movie API routes. */
  private baseUrl = API_HOST + '/api/v1.0/movies';
  /** @description Default number of movie records requested per page. */
  pageSize: number = 10;

  /**
   * Creates the movie service.
   * @param http Angular HTTP client used for movie requests.
   */
  constructor(private http: HttpClient) {}

  /**
   * Retrieves one page of movies.
   * @param page One-based page number.
   * @returns Observable containing the paginated movie response.
   */
  getMovies(page: number) {
    return this.http.get<any>(this.baseUrl + '?page_num=' + page + '&per_page=' + this.pageSize);
  }

  /**
   * Retrieves a movie by its identifier.
   * @param id Movie identifier.
   * @returns Observable containing the matching movie.
   */
  getMovieById(id: any) {
    return this.http.get<any>(this.baseUrl + '/' + id);
  }

  /**
   * Searches movies using optional keyword and genre filters.
   * @param page One-based page number.
   * @param keyword Optional title or keyword search term.
   * @param genre Optional genre filter.
   * @returns Observable containing matching movies.
   */
  searchMovies(page: number, keyword: string, genre: string) {
    let url = this.baseUrl + '/search?page_num=' + page + '&per_page=' + this.pageSize;

    if (keyword && keyword.trim() !== '') {
      url += '&keyword=' + keyword.trim();
    }

    if (genre && genre.trim() !== '') {
      url += '&genre=' + genre.trim();
    }

    return this.http.get<any>(url);
  }

  /**
   * Retrieves movies ordered from newest to oldest.
   * @param page One-based page number.
   * @returns Observable containing the paginated movie response.
   */
  getMoviesDescending(page: number) {
    return this.http.get<any>(
      this.baseUrl + '/descending?page_num=' + page + '&per_page=' + this.pageSize,
    );
  }

  /**
   * Retrieves movies ordered from oldest to newest.
   * @param page One-based page number.
   * @returns Observable containing the paginated movie response.
   */
  getMoviesAscending(page: number) {
    return this.http.get<any>(
      this.baseUrl + '/ascending?page_num=' + page + '&per_page=' + this.pageSize,
    );
  }

  /**
   * Retrieves the most popular movies.
   * @param page One-based page number.
   * @returns Observable containing the paginated movie response.
   */
  getPopularMovies(page: number) {
    return this.http.get<any>(
      this.baseUrl + '/popular?page_num=' + page + '&per_page=' + this.pageSize,
    );
  }

  /**
   * Retrieves movies that have reviews.
   * @param page One-based page number.
   * @returns Observable containing the paginated movie response.
   */
  getMoviesWithReviews(page: number) {
    return this.http.get<any>(
      this.baseUrl + '/has-reviews?page_num=' + page + '&per_page=' + this.pageSize,
    );
  }

  /**
   * Finds movies by title.
   * @param title Movie title to search for.
   * @returns Observable containing matching movies.
   */
  getMovieByTitle(title: string) {
    return this.http.get<any>(`${this.baseUrl}/title`, {
      params: { title },
    });
  }

  /**
   * Creates a movie using the current access token.
   * @param movieData Movie fields to submit.
   * @returns Observable containing the created movie response.
   */
  addMovie(movieData: any) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token,
    });

    return this.http.post<any>(this.baseUrl, movieData, { headers: headers });
  }

  /**
   * Updates a movie using the current access token.
   * @param id Movie identifier.
   * @param movieData Movie fields to update.
   * @returns Observable containing the update response.
   */
  editMovie(id: string, movieData: any) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token,
    });

    return this.http.patch<any>(this.baseUrl + '/' + id, movieData, { headers: headers });
  }

  /**
   * Deletes a movie using the current access token.
   * @param id Movie identifier.
   * @returns Observable containing the deletion response.
   */
  deleteMovie(id: string) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token,
    });

    return this.http.delete<any>(this.baseUrl + '/' + id, { headers: headers });
  }
}

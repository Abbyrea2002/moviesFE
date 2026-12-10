import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { API_HOST } from '../utils/constants';

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  pageSize: number = 10;
  private baserUrl = API_HOST + '/api/v1.0/movies';

  constructor(private http: HttpClient) {}

  addReview(movieId: string, reviewData: any) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token
    });

    return this.http.post<any>(
      this.baserUrl + '/' + movieId + '/reviews',
      reviewData,
      { headers: headers }
    );
  }

  getAllReviews(movieId: string, page: number, pageSize: number = this.pageSize) {
    return this.http.get<any>(
      this.baserUrl + '/' + movieId + '/reviews?page_num=' +
      page + '&per_page=' + pageSize
    );
  }

  getReview(movieId: string, reviewId: string) {
    return this.http.get<any>(
      this.baserUrl + '/' + movieId + '/reviews/' + reviewId
    );
  }

  getMovieReviewStats(movieId: string) {
    return this.http.get<any>(
      this.baserUrl + '/' + movieId + '/reviews/stats'
    );
  }

  editReview(movieId: string, reviewId: string, reviewData: any) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token
    });

    return this.http.patch<any>(
      this.baserUrl + '/' + movieId + '/reviews/' + reviewId,
      reviewData,
      { headers: headers }
    );
  }

  deleteReview(movieId: string, reviewId: string) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token
    });

    return this.http.delete<any>(
      this.baserUrl + '/' + movieId + '/reviews/' + reviewId,
      { headers: headers }
    );
  }
}


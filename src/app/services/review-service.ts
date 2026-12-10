import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { API_HOST } from '../utils/constants';

/** HTTP client for listing and managing movie reviews. */
@Injectable({
  providedIn: 'root',
})
export class ReviewService {
  /** @description Default number of review records requested per page. */
  pageSize: number = 10;
  /** @description Base URL for movie and review API routes. */
  private baserUrl = API_HOST + '/api/v1.0/movies';

  /**
   * Creates the review service.
   */
  constructor(
    /** @description Angular HTTP client used for review requests. */
    private http: HttpClient,
  ) {}

  /**
   * Creates a review using the current access token.
   * @param movieId Movie identifier associated with the review.
   * @param reviewData Review fields to submit.
   * @returns Observable containing the created review response.
   */
  addReview(movieId: string, reviewData: any) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token,
    });

    return this.http.post<any>(this.baserUrl + '/' + movieId + '/reviews', reviewData, {
      headers: headers,
    });
  }

  /**
   * Retrieves one page of reviews for a movie.
   * @param movieId Movie identifier.
   * @param page One-based page number.
   * @param pageSize Number of reviews requested per page.
   * @returns Observable containing the paginated review response.
   */
  getAllReviews(movieId: string, page: number, pageSize: number = this.pageSize) {
    return this.http.get<any>(
      this.baserUrl + '/' + movieId + '/reviews?page_num=' + page + '&per_page=' + pageSize,
    );
  }

  /**
   * Retrieves one review by its identifier.
   * @param movieId Movie identifier associated with the review.
   * @param reviewId Review identifier.
   * @returns Observable containing the matching review.
   */
  getReview(movieId: string, reviewId: string) {
    return this.http.get<any>(this.baserUrl + '/' + movieId + '/reviews/' + reviewId);
  }

  /**
   * Retrieves review statistics for a movie.
   * @param movieId Movie identifier.
   * @returns Observable containing review statistics.
   */
  getMovieReviewStats(movieId: string) {
    return this.http.get<any>(this.baserUrl + '/' + movieId + '/reviews/stats');
  }

  /**
   * Updates a review using the current access token.
   * @param movieId Movie identifier associated with the review.
   * @param reviewId Review identifier.
   * @param reviewData Review fields to update.
   * @returns Observable containing the update response.
   */
  editReview(movieId: string, reviewId: string, reviewData: any) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token,
    });

    return this.http.patch<any>(
      this.baserUrl + '/' + movieId + '/reviews/' + reviewId,
      reviewData,
      { headers: headers },
    );
  }

  /**
   * Deletes a review using the current access token.
   * @param movieId Movie identifier associated with the review.
   * @param reviewId Review identifier.
   * @returns Observable containing the deletion response.
   */
  deleteReview(movieId: string, reviewId: string) {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token,
    });

    return this.http.delete<any>(this.baserUrl + '/' + movieId + '/reviews/' + reviewId, {
      headers: headers,
    });
  }
}

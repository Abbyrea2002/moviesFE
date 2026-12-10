import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { ReviewService } from './review-service';
import { API_HOST } from '../utils/constants';

describe('ReviewService', () => {
  let service: ReviewService;
  let http: HttpTestingController;
  const baseUrl = `${API_HOST}/api/v1.0/movies`;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(ReviewService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('gets paginated reviews, a single review, and review statistics', () => {
    service.getAllReviews('movie-id', 2).subscribe();
    expect(
      http.expectOne(`${baseUrl}/movie-id/reviews?page_num=2&per_page=10`).request.method,
    ).toBe('GET');

    service.getAllReviews('movie-id', 1, 25).subscribe();
    expect(
      http.expectOne(`${baseUrl}/movie-id/reviews?page_num=1&per_page=25`).request.method,
    ).toBe('GET');

    service.getReview('movie-id', 'review-id').subscribe();
    expect(http.expectOne(`${baseUrl}/movie-id/reviews/review-id`).request.method).toBe('GET');

    service.getMovieReviewStats('movie-id').subscribe();
    expect(http.expectOne(`${baseUrl}/movie-id/reviews/stats`).request.method).toBe('GET');
  });

  it('creates, edits, and deletes reviews with the access token', () => {
    localStorage.setItem('token', 'session-token');
    const review = { comment: 'Great film', stars: 5 };

    service.addReview('movie-id', review).subscribe();
    const createRequest = http.expectOne(`${baseUrl}/movie-id/reviews`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(review);
    expect(createRequest.request.headers.get('x-access-token')).toBe('session-token');
    createRequest.flush({});

    service.editReview('movie-id', 'review-id', review).subscribe();
    const updateRequest = http.expectOne(`${baseUrl}/movie-id/reviews/review-id`);
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.body).toEqual(review);
    expect(updateRequest.request.headers.get('x-access-token')).toBe('session-token');
    updateRequest.flush({});

    service.deleteReview('movie-id', 'review-id').subscribe();
    const deleteRequest = http.expectOne(`${baseUrl}/movie-id/reviews/review-id`);
    expect(deleteRequest.request.method).toBe('DELETE');
    expect(deleteRequest.request.headers.get('x-access-token')).toBe('session-token');
    deleteRequest.flush({});
  });
});

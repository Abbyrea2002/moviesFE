import { provideHttpClient } from '@angular/common/http';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { TestMovieService } from './test-movie-service';
import { AuthService } from '../../services/auth-service';
import { MovieService } from '../../services/movie-service';
import { ReviewService } from '../../services/review-service';

describe('TestMovieService', () => {
  let fixture: ComponentFixture<TestMovieService>;
  let movieService: {
    getMovies: ReturnType<typeof vi.fn>;
    getMovieById: ReturnType<typeof vi.fn>;
    getMovieByTitle: ReturnType<typeof vi.fn>;
    searchMovies: ReturnType<typeof vi.fn>;
    getMoviesDescending: ReturnType<typeof vi.fn>;
    getMoviesAscending: ReturnType<typeof vi.fn>;
    getPopularMovies: ReturnType<typeof vi.fn>;
    getMoviesWithReviews: ReturnType<typeof vi.fn>;
    addMovie: ReturnType<typeof vi.fn>;
    editMovie: ReturnType<typeof vi.fn>;
    deleteMovie: ReturnType<typeof vi.fn>;
  };
  let reviewService: {
    getAllReviews: ReturnType<typeof vi.fn>;
    getReview: ReturnType<typeof vi.fn>;
    getMovieReviewStats: ReturnType<typeof vi.fn>;
    addReview: ReturnType<typeof vi.fn>;
    editReview: ReturnType<typeof vi.fn>;
    deleteReview: ReturnType<typeof vi.fn>;
  };
  let authService: { isAdmin: ReturnType<typeof vi.fn> };
  let temporaryReviewComment = '';

  beforeEach(async () => {
    localStorage.clear();
    const movies = Array.from({ length: 10 }, (_, index) => ({
      _id: `page-one-${index}`,
      title: `Movie ${index}`,
      genres: ['Action'],
    }));
    let temporaryMovieOverview = '';
    let temporaryMovieDeleted = false;
    temporaryReviewComment = '';
    movieService = {
      getMovies: vi.fn((page: number) =>
        of({
          results:
            page === 1
              ? movies
              : [{ _id: 'page-two-first', title: 'Page two movie', genres: ['Drama'] }],
        }),
      ),
      getMovieById: vi.fn((id: string) => {
        if (id !== 'temporary-movie') return of(movies[0]);
        if (temporaryMovieDeleted) {
          return throwError(() => new HttpErrorResponse({ status: 404, statusText: 'Not Found' }));
        }
        return of({ _id: id, title: 'Temporary movie', overview: temporaryMovieOverview });
      }),
      getMovieByTitle: vi.fn(() => of([movies[0]])),
      searchMovies: vi.fn(() => of({ results: [{ genres: ['Action'] }] })),
      getMoviesDescending: vi.fn(() => of({ results: [] })),
      getMoviesAscending: vi.fn(() => of({ results: [] })),
      getPopularMovies: vi.fn(() => of({ results: [] })),
      getMoviesWithReviews: vi.fn(() => of({ results: [] })),
      addMovie: vi.fn((movie: { overview: string }) => {
        temporaryMovieOverview = movie.overview;
        temporaryMovieDeleted = false;
        return of({ movie_id: 'temporary-movie' });
      }),
      editMovie: vi.fn((_id: string, movie: { overview: string }) => {
        temporaryMovieOverview = movie.overview;
        return of({});
      }),
      deleteMovie: vi.fn(() => {
        temporaryMovieDeleted = true;
        return of({});
      }),
    };
    reviewService = {
      getAllReviews: vi.fn(() =>
        of({ results: [{ _id: 'existing-review', comment: 'Existing review', stars: 4 }] }),
      ),
      getReview: vi.fn((_movieId: string, reviewId: string) =>
        reviewId === 'temporary-review'
          ? of({ _id: reviewId, comment: temporaryReviewComment, stars: 4 })
          : of({ _id: 'existing-review', comment: 'Existing review', stars: 4 }),
      ),
      getMovieReviewStats: vi.fn(() => of({ average: 4 })),
      addReview: vi.fn(() =>
        throwError(() => new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' })),
      ),
      editReview: vi.fn((_movieId: string, _reviewId: string, review: { comment: string }) => {
        temporaryReviewComment = review.comment;
        return of({});
      }),
      deleteReview: vi.fn(() => of({})),
    };
    authService = { isAdmin: vi.fn(() => false) };

    await TestBed.configureTestingModule({
      imports: [TestMovieService],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: MovieService, useValue: movieService },
        { provide: ReviewService, useValue: reviewService },
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestMovieService);
    fixture.detectChanges();
    await fixture.whenStable();
    await vi.waitFor(() => {
      expect(fixture.componentInstance.test_output()).toHaveLength(18);
    });
  });

  afterEach(() => localStorage.clear());

  it('renders a report covering each service endpoint', () => {
    const report = fixture.componentInstance.test_output();
    expect(report).toHaveLength(18);
    expect(report.every((result) => !result.startsWith('FAIL:'))).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Test Report');
    expect(report.some((result) => result.includes('MovieService.getMoviesDescending'))).toBe(true);
    expect(report.some((result) => result.includes('ReviewService.getMovieReviewStats'))).toBe(
      true,
    );
  });

  it('calls the movie and review services for each check', () => {
    expect(movieService.getMovies).toHaveBeenCalledWith(1);
    expect(movieService.getMovies).toHaveBeenCalledWith(2);
    expect(movieService.getMovieById).toHaveBeenCalledWith('page-one-0');
    expect(movieService.getMovieByTitle).toHaveBeenCalledWith('Movie 0');
    expect(reviewService.getAllReviews).toHaveBeenCalledWith('page-one-0', 1);
    expect(reviewService.getReview).toHaveBeenCalledWith('page-one-0', 'existing-review');
    expect(movieService.searchMovies).toHaveBeenCalledWith(1, '', 'Action');
    expect(reviewService.addReview).toHaveBeenCalledOnce();
  });

  it('creates and removes temporary movie and review records for an admin with a token', async () => {
    localStorage.setItem('token', 'valid-token');
    authService.isAdmin.mockReturnValue(true);
    reviewService.addReview.mockImplementation((_movieId: string, review: { comment: string }) => {
      temporaryReviewComment = review.comment;
      return of({ review_id: 'temporary-review' });
    });

    await fixture.componentInstance.runTests();

    expect(reviewService.addReview).toHaveBeenCalledTimes(2);
    expect(movieService.addMovie).toHaveBeenCalledOnce();
    expect(movieService.editMovie).toHaveBeenCalledWith(
      'temporary-movie',
      expect.objectContaining({ overview: expect.stringContaining('Updated.') }),
    );
    expect(movieService.deleteMovie).toHaveBeenCalledWith('temporary-movie');
    expect(reviewService.editReview).toHaveBeenCalledWith(
      'page-one-0',
      'temporary-review',
      expect.objectContaining({ stars: 4 }),
    );
    expect(reviewService.deleteReview).toHaveBeenCalledWith('page-one-0', 'temporary-review');
    expect(
      fixture.componentInstance.test_output().every((result) => result.startsWith('PASS:')),
    ).toBe(true);
  });
});

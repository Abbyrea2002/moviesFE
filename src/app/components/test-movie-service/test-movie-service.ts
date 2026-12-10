import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth-service';
import { MovieService } from '../../services/movie-service';
import { ReviewService } from '../../services/review-service';

/** Runs live movie and review API checks and displays their results. */
@Component({
  selector: 'app-test-movie-service',
  standalone: true,
  templateUrl: './test-movie-service.html',
  styleUrl: './test-movie-service.css',
})
export class TestMovieService implements OnInit {
  /** @description Ordered PASS, FAIL, and SKIP results rendered in the browser. */
  test_output = signal<string[]>([]);
  /** @description Whether the live API report is currently running. */
  isRunning = signal(false);

  /** @description Authentication state used to gate protected write checks. */
  private authService = inject(AuthService);
  /** @description Movie API service exercised by the report. */
  private movieService = inject(MovieService);
  /** @description Review API service exercised by the report. */
  private reviewService = inject(ReviewService);

  /** Runs the live API report when the component initializes. */
  ngOnInit(): void {
    void this.runTests();
  }

  /** Runs all supported movie and review API checks and records their results. */
  async runTests(): Promise<void> {
    if (this.isRunning()) return;

    this.isRunning.set(true);
    this.test_output.set([]);
    let pageOneMovies: any[] = [];
    let movieId = '';
    let reviews: any[] = [];
    let reviewMovieId = '';
    let existingReview: any = null;
    let testMovieId = '';
    let testReviewId = '';
    const testMovieTitle = `FE19 API test ${Date.now()}`;
    const testReviewComment = `FE19 test review ${Date.now()}`;

    await this.runCheck('MovieService.getMovies(1)', async () => {
      const response = await firstValueFrom(this.movieService.getMovies(1));
      pageOneMovies = this.getResults(response);
      if (pageOneMovies.length !== 10) {
        throw new Error(`Expected 10 movies, received ${pageOneMovies.length}.`);
      }
      movieId = this.getMovieId(pageOneMovies[0]);
    });

    await this.runCheck('MovieService.getMovies(2)', async () => {
      const pageTwoMovies = this.getResults(await firstValueFrom(this.movieService.getMovies(2)));
      if (!movieId || !pageTwoMovies[0]?._id || movieId === this.getMovieId(pageTwoMovies[0])) {
        throw new Error('The first movie on page 2 is missing or matches page 1.');
      }
    });

    await this.runCheck('MovieService.getMovieById(id)', async () => {
      if (!movieId) throw new Error('Page 1 did not include a movie ID.');
      const movie = await firstValueFrom(this.movieService.getMovieById(movieId));
      if (movie?.title !== pageOneMovies[0]?.title) {
        throw new Error(`Expected "${pageOneMovies[0]?.title}", received "${movie?.title}".`);
      }
    });

    await this.runCheck('MovieService.getMovieByTitle(title)', async () => {
      if (!pageOneMovies[0]?.title) throw new Error('Page 1 did not include a movie title.');
      const response = await firstValueFrom(
        this.movieService.getMovieByTitle(pageOneMovies[0].title),
      );
      if (!this.getResults(response).some((movie) => movie.title === pageOneMovies[0].title)) {
        throw new Error('The title search did not return the requested movie.');
      }
    });

    await this.runCheck('MovieService.searchMovies(page, keyword, genre)', async () => {
      const movies = this.getResults(
        await firstValueFrom(this.movieService.searchMovies(1, '', 'Action')),
      );
      if (movies.length === 0 || !movies.every((movie) => movie.genres?.includes('Action'))) {
        throw new Error('No results were returned, or a result did not include the Action genre.');
      }
    });

    await this.checkMovieList('MovieService.getMoviesDescending(page)', () =>
      this.movieService.getMoviesDescending(1),
    );
    await this.checkMovieList('MovieService.getMoviesAscending(page)', () =>
      this.movieService.getMoviesAscending(1),
    );
    await this.checkMovieList('MovieService.getPopularMovies(page)', () =>
      this.movieService.getPopularMovies(1),
    );
    await this.checkMovieList('MovieService.getMoviesWithReviews(page)', () =>
      this.movieService.getMoviesWithReviews(1),
    );

    await this.runCheck('ReviewService.getAllReviews(movieId, page)', async () => {
      if (!movieId) throw new Error('Page 1 did not include a movie ID.');
      const response = await firstValueFrom(this.reviewService.getAllReviews(movieId, 1));
      if (!Array.isArray(response?.results)) {
        throw new Error('The review response does not contain a results array.');
      }
      reviews = response.results;
      reviewMovieId = movieId;
      existingReview = reviews[0] ?? null;
    });

    await this.runCheck('ReviewService.getReview(movieId, reviewId)', async () => {
      if (!existingReview) {
        const moviesWithReviews = this.getResults(
          await firstValueFrom(this.movieService.getMoviesWithReviews(1)),
        );
        for (const movie of moviesWithReviews) {
          const candidateMovieId = this.getMovieId(movie);
          if (!candidateMovieId) continue;
          const response = await firstValueFrom(
            this.reviewService.getAllReviews(candidateMovieId, 1),
          );
          const candidateReview = this.getResults(response)[0];
          if (candidateReview) {
            reviewMovieId = candidateMovieId;
            existingReview = candidateReview;
            break;
          }
        }
      }

      const reviewId = this.getReviewId(existingReview);
      if (!reviewMovieId || !reviewId) {
        throw new Error('No existing review with an ID was found to verify this endpoint.');
      }
      const response = await firstValueFrom(this.reviewService.getReview(reviewMovieId, reviewId));
      const returnedReviewId = this.getReviewId(response);
      if (!returnedReviewId) {
        throw new Error('The review response did not contain a review ID.');
      }
      if (returnedReviewId !== reviewId) {
        throw new Error('The returned review ID did not match the requested ID.');
      }
    });

    await this.runCheck('ReviewService.getMovieReviewStats(movieId)', async () => {
      if (!movieId) throw new Error('Page 1 did not include a movie ID.');
      const response = await firstValueFrom(this.reviewService.getMovieReviewStats(movieId));
      if (response == null || typeof response !== 'object') {
        throw new Error('The review statistics response was empty or invalid.');
      }
    });

    if (!this.authService.isAdmin()) {
      this.skipCheck('MovieService.addMovie(movie)', 'Requires an admin session.');
      this.skipCheck('MovieService.editMovie(id, movie)', 'Requires an admin session.');
      this.skipCheck('MovieService.deleteMovie(id)', 'Requires an admin session.');
    } else {
      const testMovie = this.createTestMovie(testMovieTitle);
      await this.runCheck('MovieService.addMovie(movie)', async () => {
        const response = await firstValueFrom(this.movieService.addMovie(testMovie));
        testMovieId = this.getMovieId(response) || this.getMovieId(response?.movie);
        if (!testMovieId) {
          const lookup = await firstValueFrom(this.movieService.getMovieByTitle(testMovieTitle));
          testMovieId = this.getMovieId(
            this.getResults(lookup).find((movie) => movie.title === testMovieTitle),
          );
        }
        if (!testMovieId) {
          throw new Error('Movie was added but its ID was unavailable for safe cleanup.');
        }
      });

      await this.runCheck('MovieService.editMovie(id, movie)', async () => {
        if (!testMovieId) throw new Error('The temporary movie was not created.');
        const updatedOverview = `${testMovie.overview} Updated.`;
        await firstValueFrom(
          this.movieService.editMovie(testMovieId, { overview: updatedOverview }),
        );
        const updatedMovie = await firstValueFrom(this.movieService.getMovieById(testMovieId));
        if (updatedMovie?.overview !== updatedOverview) {
          throw new Error('The temporary movie did not return the updated overview.');
        }
      });

      await this.runCheck('MovieService.deleteMovie(id)', async () => {
        if (!testMovieId) throw new Error('The temporary movie was not created.');
        await firstValueFrom(this.movieService.deleteMovie(testMovieId));
        try {
          await firstValueFrom(this.movieService.getMovieById(testMovieId));
        } catch (error) {
          if (error instanceof HttpErrorResponse && error.status === 404) {
            testMovieId = '';
            return;
          }
          throw error;
        }
        throw new Error('The temporary movie is still available after the delete request.');
      });
    }

    if (!localStorage.getItem('token')) {
      await this.runCheck(
        'ReviewService.addReview(movieId, review) rejects logged-out users',
        async () => {
          if (!movieId) throw new Error('Page 1 did not include a movie ID.');
          try {
            await firstValueFrom(
              this.reviewService.addReview(movieId, {
                comment: testReviewComment,
                stars: 5,
              }),
            );
          } catch (error) {
            if (error instanceof HttpErrorResponse && error.status === 401) return;
            throw error;
          }
          throw new Error(
            'The logged-out review request was accepted instead of returning HTTP 401.',
          );
        },
      );
      this.skipCheck('ReviewService.editReview(movieId, reviewId, review)', 'Requires a JWT.');
      this.skipCheck('ReviewService.deleteReview(movieId, reviewId)', 'Requires a JWT.');
    } else {
      await this.runCheck('ReviewService.addReview(movieId, review)', async () => {
        if (!movieId) throw new Error('Page 1 did not include a movie ID.');
        const created = await firstValueFrom(
          this.reviewService.addReview(movieId, {
            comment: testReviewComment,
            stars: 5,
          }),
        );
        testReviewId = this.getReviewId(created);
        if (!testReviewId) {
          const response = await firstValueFrom(this.reviewService.getAllReviews(movieId, 1, 1000));
          testReviewId = this.getReviewId(
            this.getResults(response).find((review) => review.comment === testReviewComment),
          );
        }
        if (!testReviewId) {
          throw new Error(
            'Review was added but its ID was unavailable; manual cleanup may be needed.',
          );
        }
      });

      await this.runCheck('ReviewService.editReview(movieId, reviewId, review)', async () => {
        if (!testReviewId || !movieId) throw new Error('The temporary review was not created.');
        const updatedComment = `${testReviewComment} updated`;
        await firstValueFrom(
          this.reviewService.editReview(movieId, testReviewId, {
            comment: updatedComment,
            stars: 4,
          }),
        );
        const updatedReview = await firstValueFrom(
          this.reviewService.getReview(movieId, testReviewId),
        );
        if (this.getReview(updatedReview)?.comment !== updatedComment) {
          throw new Error('The temporary review did not return the updated comment.');
        }
      });

      await this.runCheck('ReviewService.deleteReview(movieId, reviewId)', async () => {
        if (!testReviewId || !movieId) throw new Error('The temporary review was not created.');
        await firstValueFrom(this.reviewService.deleteReview(movieId, testReviewId));
        const response = await firstValueFrom(this.reviewService.getAllReviews(movieId, 1, 1000));
        if (
          this.getResults(response).some(
            (review) =>
              this.getReviewId(review) === testReviewId ||
              review.comment === testReviewComment ||
              review.comment === `${testReviewComment} updated`,
          )
        ) {
          throw new Error('The temporary review is still present after the delete request.');
        }
        testReviewId = '';
      });
    }

    if (testMovieId || testReviewId) {
      this.test_output.update((results) => [
        ...results,
        'FAIL: Cleanup — a temporary record may remain; review the preceding failures.',
      ]);
    }
    this.isRunning.set(false);
  }

  /**
   * Checks that a movie-list endpoint returns a results array.
   * @param name Label displayed for this report check.
   * @param request Function that performs the movie-list request.
   */
  private async checkMovieList(name: string, request: () => ReturnType<MovieService['getMovies']>) {
    await this.runCheck(name, async () => {
      const response = await firstValueFrom(request());
      if (!Array.isArray(response?.results)) {
        throw new Error('The response does not contain a results array.');
      }
    });
  }

  /**
   * Runs one report check and stores its pass or failure result.
   * @param name Label displayed for this report check.
   * @param check Asynchronous assertion to execute.
   */
  private async runCheck(name: string, check: () => Promise<void>): Promise<void> {
    try {
      await check();
      this.test_output.update((results) => [...results, `PASS: ${name}`]);
    } catch (error) {
      this.test_output.update((results) => [
        ...results,
        `FAIL: ${name} — ${this.errorMessage(error)}`,
      ]);
    }
  }

  /**
   * Adds a skipped check to the report with its reason.
   * @param name Label displayed for the skipped check.
   * @param reason Explanation of why the check was not run.
   */
  private skipCheck(name: string, reason: string): void {
    this.test_output.update((results) => [...results, `SKIP: ${name} — ${reason}`]);
  }

  /**
   * Creates the temporary movie payload used by authenticated write checks.
   * @param title Unique title assigned to the temporary movie.
   * @returns Movie payload suitable for the create endpoint.
   */
  private createTestMovie(title: string): any {
    return {
      title,
      overview: 'Temporary FE19 service test movie; safe to remove.',
      release_year: 2020,
      runtime: 90,
      production_companies: [{ name: 'FE19 Test Studio' }],
      genres: ['Action'],
      keywords: ['fe19-test'],
      directors: [{ name: 'FE19 Test Director' }],
      cast: [{ name: 'FE19 Test Actor', character: 'Test role' }],
      statistics: {
        budget: 0,
        revenue: 0,
        popularity: 0,
        tmdb_rating: 5,
        vote_count: 1,
      },
      flags: {},
    };
  }

  /**
   * Extracts a result list from supported API response shapes.
   * @param response API response to normalize.
   * @returns Result records found in the response.
   */
  private getResults(response: any): any[] {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.results)) return response.results;
    if (response?._id || response?.id) return [response];
    return [];
  }

  /**
   * Extracts a movie identifier from supported API response shapes.
   * @param movie Movie record to inspect.
   * @returns Movie identifier, or an empty string when unavailable.
   */
  private getMovieId(movie: any): string {
    const id = movie?._id ?? movie?.id ?? movie?.movie_id ?? movie?.inserted_id;
    if (typeof id === 'string') return id;
    if (typeof id?.$oid === 'string') return id.$oid;
    return '';
  }

  /**
   * Extracts a review identifier from supported API response shapes.
   * @param review Review record or wrapper to inspect.
   * @returns Review identifier, or an empty string when unavailable.
   */
  private getReviewId(review: any): string {
    const target = this.getReview(review);
    const id = target?._id ?? target?.id ?? target?.review_id ?? target?.inserted_id;
    if (typeof id === 'string') return id;
    if (typeof id?.$oid === 'string') return id.$oid;
    return '';
  }

  /**
   * Unwraps review data returned directly or inside a response wrapper.
   * @param review Review record or wrapper to normalize.
   * @returns The unwrapped review record.
   */
  private getReview(review: any): any {
    return review?.review ?? review?.data ?? review;
  }

  /**
   * Converts an unknown check error into concise report text.
   * @param error Error caught while running a check.
   * @returns Human-readable error message.
   */
  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return `HTTP ${error.status || 'network error'}${error.statusText ? `: ${error.statusText}` : ''}`;
    }
    return error instanceof Error ? error.message : String(error);
  }
}

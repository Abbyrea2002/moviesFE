import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Movie } from './movie';
import { Reviews } from '../reviews/reviews';
import { MovieService } from '../../services/movie-service';
import { PosterService } from '../../services/poster-service';
import { ReviewService } from '../../services/review-service';
import { AuthService } from '../../services/auth-service';

describe('Movie', () => {
  let component: Movie;
  let fixture: ComponentFixture<Movie>;
  let movieService: {
    getMovieById: ReturnType<typeof vi.fn>;
    searchMovies: ReturnType<typeof vi.fn>;
    deleteMovie: ReturnType<typeof vi.fn>;
  };
  let posterService: { getPosterUrl: ReturnType<typeof vi.fn> };
  let reviewService: { getAllReviews: ReturnType<typeof vi.fn> };
  let routeParams: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let router: Router;

  beforeEach(async () => {
    const currentMovie = {
      _id: 'movie-id',
      title: 'Current',
      release_year: 2000,
      genres: ['Drama'],
      reviews: [],
    };
    const similarMovies = Array.from({ length: 5 }, (_, index) => ({
      _id: `similar-${index}`,
      title: `Similar ${index}`,
      release_year: 2001 + index,
    }));
    routeParams = new BehaviorSubject(convertToParamMap({ id: 'movie-id' }));
    movieService = {
      getMovieById: vi.fn(() => of(currentMovie)),
      searchMovies: vi.fn(() => of({ results: [currentMovie, ...similarMovies] })),
      deleteMovie: vi.fn(() => of({})),
    };
    posterService = { getPosterUrl: vi.fn(() => of('poster-url')) };
    reviewService = { getAllReviews: vi.fn(() => of({ results: [] })) };

    TestBed.overrideComponent(Movie, {
      set: {
        providers: [
          { provide: MovieService, useValue: movieService },
          { provide: PosterService, useValue: posterService },
        ],
      },
    });
    TestBed.overrideComponent(Reviews, {
      set: { providers: [{ provide: ReviewService, useValue: reviewService }] },
    });
    await TestBed.configureTestingModule({
      imports: [Movie],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: 'movie-id' }) },
            paramMap: routeParams.asObservable(),
          },
        },
        {
          provide: AuthService,
          useValue: {
            isAdmin: () => false,
            isLoggedIn: () => false,
            currentUser: () => '',
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    fixture = TestBed.createComponent(Movie);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('loads the selected movie, its poster, and up to four similar movies', () => {
    expect(movieService.getMovieById).toHaveBeenCalledWith('movie-id');
    expect(component.movie_list()[0]._id).toBe('movie-id');
    expect(component.posterUrl()).toBe('poster-url');
    expect(component.similar_movies()).toHaveLength(4);
    expect(component.similar_movies().every((movie) => movie.posterUrl === 'poster-url')).toBe(
      true,
    );
    expect(component.similar_movies().some((movie) => movie._id === 'movie-id')).toBe(false);
  });

  it('resets edit state and scrolls when the route movie changes', () => {
    component.isEditing.set(true);
    routeParams.next(convertToParamMap({ id: 'next-id' }));

    expect(component.isEditing()).toBe(false);
    expect(movieService.getMovieById).toHaveBeenLastCalledWith('next-id');
    expect(window.scrollTo).toHaveBeenCalledTimes(2);
  });

  it('shows a delete error and clears the action message', () => {
    movieService.deleteMovie.mockReturnValue(
      throwError(() => ({ status: 404, error: { error: 'Movie not found' } })),
    );
    component.confirmingDelete.set(true);
    component.deleteMovie('movie-id');

    expect(component.confirmingDelete()).toBe(false);
    expect(component.actionMessage()).toBe('This movie could not be found.');
    component.clearActionMessage();
    expect(component.actionMessage()).toBe('');
  });

  it('navigates to the directory after a successful delete', () => {
    vi.useFakeTimers();
    component.deleteMovie('movie-id');

    expect(component.actionMessage()).toBe('Movie deleted successfully.');
    expect(component.actionSuccess()).toBe(true);
    vi.advanceTimersByTime(1200);
    expect(router.navigate).toHaveBeenCalledWith(['/movies']);
  });

  it('exits edit mode and reloads after saving', () => {
    component.isEditing.set(true);
    component.onMovieSaved();

    expect(component.isEditing()).toBe(false);
    expect(movieService.getMovieById).toHaveBeenCalledTimes(2);
  });
});

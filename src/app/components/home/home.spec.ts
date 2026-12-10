import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Home } from './home';
import { MovieService } from '../../services/movie-service';
import { PosterService } from '../../services/poster-service';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;
  let movieService: {
    getPopularMovies: ReturnType<typeof vi.fn>;
    getMoviesDescending: ReturnType<typeof vi.fn>;
    searchMovies: ReturnType<typeof vi.fn>;
  };
  let posterService: { getPosterUrl: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    const featured = { _id: 'popular-1', title: 'Featured', release_year: 2020 };
    movieService = {
      getPopularMovies: vi.fn(() => of({ results: [featured] })),
      getMoviesDescending: vi.fn(() => of({ results: [] })),
      searchMovies: vi.fn(() => of({ results: [] })),
    };
    posterService = { getPosterUrl: vi.fn(() => of('https://example.test/poster.jpg')) };

    TestBed.overrideComponent(Home, {
      set: {
        providers: [{ provide: PosterService, useValue: posterService }],
      },
    });
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: MovieService, useValue: movieService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the featured movie, removes empty shelves, and attaches posters', () => {
    expect(component.featuredMovie()?._id).toBe('popular-1');
    expect(component.rows().map((row) => row.title)).toEqual(['Most Popular']);
    expect(component.rows()[0].movies[0].posterUrl).toBe('https://example.test/poster.jpg');
    expect(component.loading()).toBe(false);
    expect(movieService.searchMovies).toHaveBeenCalledTimes(4);
  });

  it('supports API responses that return movies instead of results', () => {
    movieService.getMoviesDescending.mockReturnValue(of({ movies: [{ _id: 'newest' }] }));
    component.loadHomeRows();

    expect(component.rows().map((row) => row.title)).toEqual(['Most Popular', 'Newest Releases']);
    expect(component.rows()[1].movies).toEqual([
      { _id: 'newest', posterUrl: 'https://example.test/poster.jpg' },
    ]);
  });

  it('reports load failures and allows the error to be cleared', () => {
    movieService.getPopularMovies.mockReturnValue(
      throwError(() => ({ status: 404, error: { error: 'Movie not found' } })),
    );

    component.loadHomeRows();

    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('This movie could not be found.');
    component.clearError();
    expect(component.errorMessage()).toBe('');
  });

  it('scrolls a shelf in the requested direction', () => {
    const scrollBy = vi.fn();
    component.scrollRow({ scrollBy } as unknown as HTMLElement, 'right');

    expect(scrollBy).toHaveBeenCalledWith({ left: 560, behavior: 'smooth' });
  });
});

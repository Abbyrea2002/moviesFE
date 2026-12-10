import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Movies } from './movies';
import { MovieService } from '../../services/movie-service';
import { PosterService } from '../../services/poster-service';
import { AuthService } from '../../services/auth-service';

describe('Movies', () => {
  let component: Movies;
  let fixture: ComponentFixture<Movies>;
  let movieService: {
    getMovies: ReturnType<typeof vi.fn>;
    searchMovies: ReturnType<typeof vi.fn>;
    getPopularMovies: ReturnType<typeof vi.fn>;
    getMoviesDescending: ReturnType<typeof vi.fn>;
    getMoviesAscending: ReturnType<typeof vi.fn>;
    getMoviesWithReviews: ReturnType<typeof vi.fn>;
  };
  let posterService: { getPosterUrl: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    sessionStorage.clear();
    const response = {
      results: [{ _id: 'one', title: 'Alien', release_year: 1979 }],
      total_items: 1,
      total_pages: 3,
    };
    movieService = {
      getMovies: vi.fn(() => of(response)),
      searchMovies: vi.fn(() => of(response)),
      getPopularMovies: vi.fn(() => of(response)),
      getMoviesDescending: vi.fn(() => of(response)),
      getMoviesAscending: vi.fn(() => of(response)),
      getMoviesWithReviews: vi.fn(() => of(response)),
    };
    posterService = { getPosterUrl: vi.fn(() => of('poster-url')) };

    TestBed.overrideComponent(Movies, {
      set: {
        providers: [
          { provide: MovieService, useValue: movieService },
          { provide: PosterService, useValue: posterService },
        ],
      },
    });
    await TestBed.configureTestingModule({
      imports: [Movies],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: AuthService, useValue: { isAdmin: () => false } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Movies);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('loads movies, pagination totals, and poster URLs', () => {
    expect(movieService.getMovies).toHaveBeenCalledOnce();
    expect(component.movie_list[0].title).toBe('Alien');
    expect(component.movie_list[0].posterUrl).toBe('poster-url');
    expect(component.totalItems).toBe(1);
    expect(component.totalPages).toBe(3);
    expect(sessionStorage.getItem('page')).toBe('1');
  });

  it('applies search and genre filters and resets an empty search', () => {
    component.searchQuery = ' alien ';
    component.selectedGenre = 'Crime';
    component.applySearchAndFilter();

    expect(component.activeMode).toBe('search');
    expect(movieService.searchMovies).toHaveBeenCalledWith(1, ' alien ', 'Crime');

    component.searchQuery = ' ';
    component.selectedGenre = '';
    component.applySearchAndFilter();
    expect(component.activeMode).toBe('all');
    expect(movieService.getMovies).toHaveBeenCalledTimes(2);
  });

  it('changes list modes and clears filters outside search mode', () => {
    component.searchQuery = 'Alien';
    component.selectedGenre = 'Drama';
    component.setMode('popular');

    expect(component.activeMode).toBe('popular');
    expect(component.searchQuery).toBe('');
    expect(component.selectedGenre).toBe('');
    expect(movieService.getPopularMovies).toHaveBeenCalledWith(1);
  });

  it('moves between pages and scrolls to the top when going forward', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    component.nextPage();

    expect(component.page).toBe(2);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(sessionStorage.getItem('page')).toBe('2');

    component.previousPage();
    expect(component.page).toBe(1);
    expect(scrollTo).toHaveBeenCalledOnce();

    component.previousPage();
    expect(component.page).toBe(1);
  });

  it('closes the add form and reloads after a movie is saved', () => {
    component.isAdding.set(true);
    component.onMovieAdded();

    expect(component.isAdding()).toBe(false);
    expect(movieService.getMovies).toHaveBeenCalledTimes(2);
  });
});

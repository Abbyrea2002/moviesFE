import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Navigation } from './navigation';
import { MovieService } from '../../services/movie-service';
import { AuthService } from '../../services/auth-service';

describe('Navigation', () => {
  let component: Navigation;
  let fixture: ComponentFixture<Navigation>;
  let movieService: { getMovieByTitle: ReturnType<typeof vi.fn> };
  let authService: {
    logout: ReturnType<typeof vi.fn>;
    isLoggedIn: ReturnType<typeof vi.fn>;
    currentUser: ReturnType<typeof vi.fn>;
  };
  let router: Router;

  beforeEach(async () => {
    movieService = { getMovieByTitle: vi.fn(() => of([])) };
    authService = {
      logout: vi.fn(() => of({})),
      isLoggedIn: vi.fn(() => false),
      currentUser: vi.fn(() => ''),
    };

    await TestBed.configureTestingModule({
      imports: [Navigation],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: MovieService, useValue: movieService },
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(Navigation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('does not search a blank query and reports an empty result', () => {
    const event = { preventDefault: vi.fn() } as unknown as Event;
    component.searchQuery.set('   ');
    component.onSearchSubmit(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(movieService.getMovieByTitle).not.toHaveBeenCalled();

    component.searchQuery.set('unknown');
    component.onSearchSubmit(event);
    expect(movieService.getMovieByTitle).toHaveBeenCalledWith('unknown');
    expect(component.searchError()).toBe('No matching movies found.');
    expect(component.dropdownOpen()).toBe(true);
  });

  it('normalizes search responses and reports request errors', () => {
    movieService.getMovieByTitle.mockReturnValue(of({ results: [{ _id: 'one' }] }));
    component.searchQuery.set(' title ');
    component.onSearchSubmit(new Event('submit'));
    expect(component.searchResults()).toEqual([{ _id: 'one' }]);
    expect(component.searching()).toBe(false);

    movieService.getMovieByTitle.mockReturnValue(of({ _id: 'single' }));
    component.onSearchSubmit(new Event('submit'));
    expect(component.searchResults()).toEqual([{ _id: 'single' }]);

    movieService.getMovieByTitle.mockReturnValue(
      throwError(() => ({ status: 404, error: { error: 'Movie not found' } })),
    );
    component.onSearchSubmit(new Event('submit'));
    expect(component.searchError()).toBe('No matching movies found.');
    expect(component.searchResults()).toEqual([]);
  });

  it('resolves supported movie IDs and navigates to a selected movie', () => {
    expect(component.getMovieId({ _id: 'id-string' })).toBe('id-string');
    expect(component.getMovieId({ _id: { $oid: 'oid' } })).toBe('oid');
    expect(component.getMovieId({ id: 'legacy-id' })).toBe('legacy-id');
    expect(component.getMovieId(null)).toBe('');

    component.searchQuery.set('film');
    component.selectMovie({ _id: 'selected' });

    expect(router.navigate).toHaveBeenCalledWith(['/movies', 'selected']);
    expect(component.searchQuery()).toBe('');
    expect(component.dropdownOpen()).toBe(false);
  });

  it('closes the dropdown on outside clicks and clears all search state', () => {
    component.dropdownOpen.set(true);
    const event = new MouseEvent('click');
    Object.defineProperty(event, 'target', { value: document.body });
    component.onDocumentClick(event);
    expect(component.dropdownOpen()).toBe(false);

    component.searchQuery.set('film');
    component.searchResults.set([{ _id: 'one' }]);
    component.searchError.set('error');
    component.clearSearch();
    expect(component.searchQuery()).toBe('');
    expect(component.searchResults()).toEqual([]);
    expect(component.searchError()).toBe('');
  });

  it('logs out and navigates home', () => {
    component.logout();

    expect(authService.logout).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });
});

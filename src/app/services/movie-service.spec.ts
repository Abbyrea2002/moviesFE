import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { MovieService } from './movie-service';
import { API_HOST } from '../utils/constants';

describe('MovieService', () => {
  let service: MovieService;
  let http: HttpTestingController;
  const baseUrl = `${API_HOST}/api/v1.0/movies`;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(MovieService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('requests paginated movies and movie details', () => {
    service.getMovies(1).subscribe();
    expect(http.expectOne(`${baseUrl}?page_num=1&per_page=10`).request.method).toBe('GET');

    service.getMovieById('movie-id').subscribe();
    expect(http.expectOne(`${baseUrl}/movie-id`).request.method).toBe('GET');
  });

  it('requests the selected movie list variants', () => {
    const variants = [
      [() => service.getMoviesDescending(3), `${baseUrl}/descending?page_num=3&per_page=10`],
      [() => service.getMoviesAscending(3), `${baseUrl}/ascending?page_num=3&per_page=10`],
      [() => service.getPopularMovies(3), `${baseUrl}/popular?page_num=3&per_page=10`],
      [() => service.getMoviesWithReviews(3), `${baseUrl}/has-reviews?page_num=3&per_page=10`],
    ] as const;

    variants.forEach(([requestMovies, url]) => {
      requestMovies().subscribe();
      expect(http.expectOne(url).request.method).toBe('GET');
    });
  });

  it('includes non-empty search filters and omits blank ones', () => {
    service.searchMovies(1, '  alien  ', '').subscribe();
    expect(
      http.expectOne(`${baseUrl}/search?page_num=1&per_page=10&keyword=alien`).request.method,
    ).toBe('GET');

    service.searchMovies(2, '', 'Drama').subscribe();
    expect(
      http.expectOne(`${baseUrl}/search?page_num=2&per_page=10&genre=Drama`).request.method,
    ).toBe('GET');

    service.searchMovies(3, 'Alien', 'Drama').subscribe();
    expect(
      http.expectOne(`${baseUrl}/search?page_num=3&per_page=10&keyword=Alien&genre=Drama`).request
        .method,
    ).toBe('GET');

    service.searchMovies(1, 'Avatar', 'Action').subscribe();
    const actionRequest = http.expectOne(
      `${baseUrl}/search?page_num=1&per_page=10&keyword=Avatar&genre=Action`,
    );
    expect(actionRequest.request.method).toBe('GET');
  });

  it('searches movie titles using query parameters', () => {
    service.getMovieByTitle('The Matrix').subscribe();
    const request = http.expectOne((req) => req.url === `${baseUrl}/title`);

    expect(request.request.params.get('title')).toBe('The Matrix');
    request.flush([]);
  });

  it('sends authenticated create, update, and delete requests', () => {
    localStorage.setItem('token', 'session-token');
    const movie = { title: 'Alien' };

    service.addMovie(movie).subscribe();
    const createRequest = http.expectOne(baseUrl);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(movie);
    expect(createRequest.request.headers.get('x-access-token')).toBe('session-token');
    createRequest.flush({});

    service.editMovie('movie-id', movie).subscribe();
    const updateRequest = http.expectOne(`${baseUrl}/movie-id`);
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.body).toEqual(movie);
    expect(updateRequest.request.headers.get('x-access-token')).toBe('session-token');
    updateRequest.flush({});

    service.deleteMovie('movie-id').subscribe();
    const deleteRequest = http.expectOne(`${baseUrl}/movie-id`);
    expect(deleteRequest.request.method).toBe('DELETE');
    expect(deleteRequest.request.headers.get('x-access-token')).toBe('session-token');
    deleteRequest.flush({});
  });
});

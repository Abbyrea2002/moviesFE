import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { PosterService } from './poster-service';

describe('PosterService', () => {
  let service: PosterService;
  let http: HttpTestingController;
  const baseUrl = 'https://www.omdbapi.com/';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(PosterService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('returns null without making a request for an empty title', () => {
    let result: string | null | undefined;
    service.getPosterUrl('', 2000).subscribe((url) => (result = url));

    expect(result).toBeNull();
    http.expectNone(() => true);
  });

  it('returns and caches a valid poster URL', () => {
    const url = `${baseUrl}?apikey=6762a8a9&t=The%20Matrix&y=1999`;
    let result: string | null | undefined;
    service.getPosterUrl('The Matrix', 1999).subscribe((posterUrl) => (result = posterUrl));
    http.expectOne(url).flush({ Response: 'True', Poster: 'https://example.test/poster.jpg' });

    expect(result).toBe('https://example.test/poster.jpg');
    expect(localStorage.getItem('stream_ledger_posters')).toContain(
      'https://example.test/poster.jpg',
    );

    service.getPosterUrl(' the matrix ', 1999).subscribe((posterUrl) => (result = posterUrl));
    expect(result).toBe('https://example.test/poster.jpg');
    http.expectNone(url);
  });

  it('returns null for unavailable posters and failed requests', () => {
    let result: string | null | undefined;
    service.getPosterUrl('Unknown', 2020).subscribe((url) => (result = url));
    http.expectOne(`${baseUrl}?apikey=6762a8a9&t=Unknown&y=2020`).flush({
      Response: 'True',
      Poster: 'N/A',
    });
    expect(result).toBeNull();

    service.getPosterUrl('Server Error', 2020).subscribe((url) => (result = url));
    http
      .expectOne(`${baseUrl}?apikey=6762a8a9&t=Server%20Error&y=2020`)
      .flush({}, { status: 500, statusText: 'Error' });
    expect(result).toBeNull();
  });
});

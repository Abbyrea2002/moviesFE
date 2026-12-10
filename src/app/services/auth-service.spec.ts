import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth-service';
import { API_HOST } from '../utils/constants';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  const baseUrl = `${API_HOST}/api/v1.0`;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('initializes logged-in and admin state from stored credentials', () => {
    const token = `header.${btoa(JSON.stringify({ admin: true }))}.signature`;
    localStorage.setItem('token', token);
    localStorage.setItem('username', 'admin-user');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });

    const storedService = TestBed.inject(AuthService);

    expect(storedService.isLoggedIn()).toBe(true);
    expect(storedService.currentUser()).toBe('admin-user');
    expect(storedService.isAdmin()).toBe(true);
  });

  it('logs in and updates the stored session from the response', () => {
    service.login('person', 'secret').subscribe();
    const request = http.expectOne(`${baseUrl}/login`);

    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe(`Basic ${btoa('person:secret')}`);
    request.flush({ token: 'token-value', username: 'person', admin: true });

    expect(service.isLoggedIn()).toBe(true);
    expect(service.currentUser()).toBe('person');
    expect(service.isAdmin()).toBe(true);
    expect(localStorage.getItem('token')).toBe('token-value');
  });

  it('uses the supplied username and token claim when the response omits them', () => {
    const token = `header.${btoa(JSON.stringify({ admin: true }))}.signature`;
    service.login('person', 'secret').subscribe();
    http.expectOne(`${baseUrl}/login`).flush({ token });

    expect(service.currentUser()).toBe('person');
    expect(service.isAdmin()).toBe(true);
  });

  it('registers a user', () => {
    const user = {
      name: 'Person',
      username: 'person',
      email: 'person@example.test',
      password: 'secret',
    };
    service.register(user).subscribe();
    const request = http.expectOne(`${baseUrl}/register`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(user);
    request.flush({ message: 'created' });
  });

  it('clears the session after a successful logout', () => {
    localStorage.setItem('token', 'token-value');
    service.logout().subscribe();
    const request = http.expectOne(`${baseUrl}/logout`);

    expect(request.request.headers.get('x-access-token')).toBe('token-value');
    request.flush({});

    expect(service.isLoggedIn()).toBe(false);
    expect(service.currentUser()).toBe('');
    expect(service.isAdmin()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('clears the local session even when logout fails', () => {
    localStorage.setItem('token', 'token-value');
    service.logout().subscribe({ error: () => undefined });
    http.expectOne(`${baseUrl}/logout`).flush({}, { status: 500, statusText: 'Error' });

    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
  });
});

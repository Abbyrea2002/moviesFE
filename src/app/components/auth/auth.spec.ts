import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Auth } from './auth';
import { AuthService } from '../../services/auth-service';

describe('Auth', () => {
  let component: Auth;
  let fixture: ComponentFixture<Auth>;
  let authService: { login: ReturnType<typeof vi.fn>; register: ReturnType<typeof vi.fn> };
  let router: Router;
  let routePath: string;

  beforeEach(async () => {
    authService = {
      login: vi.fn(() => of({})),
      register: vi.fn(() => of({})),
    };
    routePath = 'login';

    await TestBed.configureTestingModule({
      imports: [Auth],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        {
          provide: ActivatedRoute,
          useFactory: () => ({
            snapshot: {
              routeConfig: {
                get path() {
                  return routePath;
                },
              },
            },
          }),
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(Auth);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('selects registration mode from the current route', () => {
    routePath = 'register';
    component.ngOnInit();

    expect(component.mode()).toBe('register');
  });

  it('requires both login fields and trims the username before logging in', () => {
    const event = { preventDefault: vi.fn() } as unknown as Event;
    component.onSubmit(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.errorMessage()).toBe('Please enter both a username and password.');
    expect(authService.login).not.toHaveBeenCalled();

    component.username.set(' person ');
    component.password.set('secret');
    component.onSubmit(event);

    expect(authService.login).toHaveBeenCalledWith('person', 'secret');
    expect(router.navigate).toHaveBeenCalledWith(['/']);
    expect(component.submitting()).toBe(false);
  });

  it('validates registration and reports password mismatches', () => {
    component.mode.set('register');
    component.name.set('Person');
    component.username.set('person');
    component.email.set('person@example.test');
    component.password.set('secret1');
    component.confirmPassword.set('different');

    component.onSubmit(new Event('submit'));

    expect(component.errorMessage()).toBe('Passwords do not match.');
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('registers trimmed profile fields and returns to login on success', () => {
    component.mode.set('register');
    component.name.set(' Person ');
    component.username.set(' person ');
    component.email.set(' person@example.test ');
    component.password.set('secret1');
    component.confirmPassword.set('secret1');

    component.onSubmit(new Event('submit'));

    expect(authService.register).toHaveBeenCalledWith({
      name: 'Person',
      username: 'person',
      email: 'person@example.test',
      password: 'secret1',
    });
    expect(component.mode()).toBe('login');
    expect(component.successMessage()).toBe('Account created! Please sign in.');
    expect(component.name()).toBe('');
    expect(component.email()).toBe('');
  });

  it('shows API errors and clears passwords when switching modes', () => {
    authService.login.mockReturnValue(
      throwError(() => ({ status: 401, error: { error: 'Bad username or password' } })),
    );
    component.username.set('person');
    component.password.set('secret');
    component.onSubmit(new Event('submit'));

    expect(component.errorMessage()).toBe('Invalid username or password. Please try again.');

    component.switchMode('register');
    expect(component.password()).toBe('');
    expect(component.confirmPassword()).toBe('');
    expect(component.errorMessage()).toBe('');
  });
});

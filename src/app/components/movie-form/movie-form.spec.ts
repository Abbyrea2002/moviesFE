import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { MovieForm } from './movie-form';
import { MovieService } from '../../services/movie-service';

describe('MovieForm', () => {
  let component: MovieForm;
  let fixture: ComponentFixture<MovieForm>;
  let movieService: {
    addMovie: ReturnType<typeof vi.fn>;
    editMovie: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    movieService = {
      addMovie: vi.fn(() => of({})),
      editMovie: vi.fn(() => of({})),
    };
    await TestBed.configureTestingModule({
      imports: [MovieForm],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: MovieService, useValue: movieService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MovieForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('adds unique tags, removes items, and adds complete cast members', () => {
    component.newGenre = ' Drama ';
    component.addTag('genre');
    component.newGenre = 'Drama';
    component.addTag('genre');
    expect(component.genres()).toEqual(['Drama']);
    expect(component.newGenre).toBe('');

    component.removeItem(component.genres, 0);
    expect(component.genres()).toEqual([]);

    component.newActorName = ' Actor ';
    component.newCharacterName = ' Character ';
    component.addCastMember();
    expect(component.cast()).toEqual([{ name: 'Actor', character: 'Character' }]);
  });

  it('reports all required fields and does not submit invalid movie data', () => {
    component.onSubmit();

    expect(component.errorMessage()).toBe('Please fix the following errors before saving:');
    expect(component.fieldErrors()).toContain('Title is required.');
    expect(component.fieldErrors()).toContain('Please add at least one cast member.');
    expect(movieService.addMovie).not.toHaveBeenCalled();
  });

  it('submits a valid new movie and emits saved', () => {
    component.title = ' Alien ';
    component.overview = 'A science-fiction horror film.';
    component.release_year = 1979;
    component.runtime = 117;
    component.genres.set(['Horror']);
    component.keywords.set(['space']);
    component.productionCompanies.set(['Studio']);
    component.directors.set(['Director']);
    component.cast.set([{ name: 'Actor', character: 'Crew member' }]);
    component.budget = null;
    const saved = vi.fn();
    component.saved.subscribe(saved);

    component.onSubmit();

    expect(movieService.addMovie).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Alien',
        release_year: 1979,
        genres: ['Horror'],
        statistics: expect.objectContaining({ budget: 0 }),
      }),
    );
    expect(saved).toHaveBeenCalledOnce();
  });

  it('loads an existing movie and submits an update', () => {
    fixture.componentRef.setInput('movie', {
      _id: 'movie-id',
      title: 'Alien',
      overview: 'Overview',
      release_year: 1979,
      runtime: 117,
      genres: ['Horror'],
      keywords: ['space'],
      production_companies: [{ name: 'Studio' }],
      directors: [{ name: 'Director' }],
      cast: [{ name: 'Actor', character: 'Crew member' }],
    });
    fixture.detectChanges();

    expect(component.isEditMode()).toBe(true);
    expect(component.title).toBe('Alien');

    component.onSubmit();

    expect(movieService.editMovie).toHaveBeenCalledWith(
      'movie-id',
      expect.objectContaining({ title: 'Alien' }),
    );
  });

  it('displays API validation errors and emits cancellation', () => {
    movieService.addMovie.mockReturnValue(
      throwError(() => ({
        status: 400,
        error: { error: 'Invalid movie', fields: ['title'] },
      })),
    );
    component.title = 'Alien';
    component.overview = 'Overview';
    component.release_year = 1979;
    component.runtime = 117;
    component.genres.set(['Horror']);
    component.keywords.set(['space']);
    component.productionCompanies.set(['Studio']);
    component.directors.set(['Director']);
    component.cast.set([{ name: 'Actor', character: 'Crew member' }]);

    component.onSubmit();

    expect(component.errorMessage()).toBe('Invalid movie');
    expect(component.fieldErrors()).toEqual(['title']);

    const cancelled = vi.fn();
    component.cancelled.subscribe(cancelled);
    component.onCancel();
    expect(cancelled).toHaveBeenCalledOnce();
  });
});

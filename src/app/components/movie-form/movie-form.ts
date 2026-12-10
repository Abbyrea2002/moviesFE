import {
  Component,
  WritableSignal,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MovieService } from '../../services/movie-service';
import { parseApiError } from '../../utils/api-error';

/** Collects and validates the fields needed to create or edit a movie. */
@Component({
  selector: 'app-movie-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './movie-form.html',
  styleUrl: './movie-form.css',
})
export class MovieForm {
  /** @description Service used to create or update movie records. */
  private movieService = inject(MovieService);

  /** @description Movie being edited, or null when creating a movie. */
  movie = input<any>(null);
  /** @description Emits after a movie has been saved successfully. */
  saved = output<void>();
  /** @description Emits when the user cancels the form. */
  cancelled = output<void>();

  /** @description Whether the form is editing an existing movie. */
  isEditMode = computed(() => !!this.movie()?._id);
  /** @description General validation or API error message. */
  errorMessage = signal('');
  /** @description Validation errors associated with the form. */
  fieldErrors = signal<string[]>([]);

  /** @description Movie title entered in the form. */
  title = '';
  /** @description Movie overview entered in the form. */
  overview = '';
  /** @description Movie release year entered in the form. */
  release_year: number | null = null;
  /** @description Movie runtime in minutes entered in the form. */
  runtime: number | null = null;

  /** @description Movie budget value. */
  budget: number | null = 0;
  /** @description Movie revenue value. */
  revenue: number | null = 0;
  /** @description Movie popularity value. */
  popularity: number | null = 0;
  /** @description TMDB rating value. */
  tmdb_rating: number | null = 0;
  /** @description Number of votes associated with the rating. */
  vote_count: number | null = 0;

  /** @description Movie genres entered in the form. */
  genres = signal<string[]>([]);
  /** @description Movie keywords entered in the form. */
  keywords = signal<string[]>([]);
  /** @description Production company names entered in the form. */
  productionCompanies = signal<string[]>([]);
  /** @description Director names entered in the form. */
  directors = signal<string[]>([]);

  /** @description Cast members entered in the form. */
  cast = signal<{ name: string; character: string }[]>([]);

  /** @description Existing movie flags preserved when editing. */
  private existingFlags: any = {};

  /** @description New genre input value. */
  newGenre = '';
  /** @description New keyword input value. */
  newKeyword = '';
  /** @description New production company input value. */
  newCompany = '';
  /** @description New director input value. */
  newDirector = '';
  /** @description New actor name input value. */
  newActorName = '';
  /** @description New actor character input value. */
  newCharacterName = '';

  /** Initializes form fields from the current movie input when it changes. */
  constructor() {
    effect(() => {
      const m = this.movie();
      if (m) {
        this.title = m.title || '';
        this.overview = m.overview || '';
        this.release_year = m.release_year ?? null;
        this.runtime = m.runtime ?? null;

        this.budget = m.statistics?.budget ?? 0;
        this.revenue = m.statistics?.revenue ?? 0;
        this.popularity = m.statistics?.popularity ?? 0;
        this.tmdb_rating = m.statistics?.tmdb_rating ?? 0;
        this.vote_count = m.statistics?.vote_count ?? 0;

        this.genres.set([...(m.genres || [])]);
        this.keywords.set([...(m.keywords || [])]);
        this.directors.set(
          (m.directors || []).map((d: any) => (typeof d === 'string' ? d : d.name)),
        );
        this.productionCompanies.set(
          (m.production_companies || []).map((c: any) => (typeof c === 'string' ? c : c.name)),
        );
        this.cast.set(
          (m.cast || []).map((member: any) => ({
            name: member.name || '',
            character: member.character || '',
          })),
        );

        this.existingFlags = m.flags || {};
      }
    });
  }

  /**
   * Adds a trimmed tag to the selected list and clears its input.
   * @param field Tag category to update.
   */
  addTag(field: 'genre' | 'keyword' | 'company' | 'director') {
    if (field === 'genre') {
      this.addItem(this.genres, this.newGenre, () => (this.newGenre = ''));
    } else if (field === 'keyword') {
      this.addItem(this.keywords, this.newKeyword, () => (this.newKeyword = ''));
    } else if (field === 'company') {
      this.addItem(this.productionCompanies, this.newCompany, () => (this.newCompany = ''));
    } else if (field === 'director') {
      this.addItem(this.directors, this.newDirector, () => (this.newDirector = ''));
    }
  }

  /**
   * Adds a unique non-empty value to a signal-backed list.
   * @param list List to update.
   * @param value Candidate value to add.
   * @param clearFn Callback that clears the input value.
   */
  private addItem(list: WritableSignal<string[]>, value: string, clearFn: () => void) {
    const trimmed = value.trim();
    if (trimmed && !list().includes(trimmed)) {
      list.update((items) => [...items, trimmed]);
    }
    clearFn();
  }

  /**
   * Removes an item from a signal-backed list by index.
   * @param list List to update.
   * @param index Index of the item to remove.
   */
  removeItem(list: WritableSignal<any[]>, index: number) {
    list.update((items) => items.filter((_, i) => i !== index));
  }

  /** Adds an actor when both the actor name and character are provided. */
  addCastMember() {
    const name = this.newActorName.trim();
    const character = this.newCharacterName.trim();
    if (name && character) {
      this.cast.update((items) => [...items, { name, character }]);
      this.newActorName = '';
      this.newCharacterName = '';
    }
  }

  /** Emits the cancellation event to the parent component. */
  onCancel() {
    this.cancelled.emit();
  }

  /** Validates the form and submits a create or update request. */
  onSubmit() {
    this.errorMessage.set('');
    this.fieldErrors.set([]);

    const errors: string[] = [];

    if (!this.title.trim()) {
      errors.push('Title is required.');
    }
    if (!this.overview.trim()) {
      errors.push('Overview is required.');
    }
    if (
      this.release_year === null ||
      this.release_year === undefined ||
      Number.isNaN(Number(this.release_year)) ||
      Number(this.release_year) < 1888
    ) {
      errors.push('Please enter a valid release year (1888 or later).');
    }
    if (
      this.runtime === null ||
      this.runtime === undefined ||
      Number.isNaN(Number(this.runtime)) ||
      Number(this.runtime) <= 0
    ) {
      errors.push('Runtime must be greater than 0 minutes.');
    }
    if (this.genres().length === 0) {
      errors.push('Please add at least one genre.');
    }
    if (this.keywords().length === 0) {
      errors.push('Please add at least one keyword.');
    }
    if (this.productionCompanies().length === 0) {
      errors.push('Please add at least one production company.');
    }
    if (this.directors().length === 0) {
      errors.push('Please add at least one director.');
    }
    if (this.cast().length === 0) {
      errors.push('Please add at least one cast member.');
    }

    const toZero = (val: number | null) => Number(val ?? 0);
    const budget = toZero(this.budget);
    const revenue = toZero(this.revenue);
    const popularity = toZero(this.popularity);
    const tmdbRating = toZero(this.tmdb_rating);
    const voteCount = toZero(this.vote_count);

    if (budget < 0 || revenue < 0 || popularity < 0 || voteCount < 0) {
      errors.push('Budget, revenue, popularity, and vote count cannot be negative.');
    }
    if (tmdbRating < 0 || tmdbRating > 10) {
      errors.push('TMDB rating must be between 0 and 10.');
    }

    if (errors.length > 0) {
      this.errorMessage.set('Please fix the following errors before saving:');
      this.fieldErrors.set(errors);
      return;
    }

    const payload: any = {
      title: this.title.trim(),
      overview: this.overview.trim(),
      release_year: Number(this.release_year),
      runtime: Number(this.runtime),
      production_companies: this.productionCompanies().map((name) => ({ name })),
      genres: this.genres(),
      keywords: this.keywords(),
      directors: this.directors().map((name) => ({ name })),
      cast: this.cast(),
      statistics: {
        budget,
        revenue,
        popularity,
        tmdb_rating: tmdbRating,
        vote_count: voteCount,
      },
      flags: this.existingFlags,
    };

    if (this.isEditMode()) {
      this.movieService.editMovie(this.movie()._id, payload).subscribe({
        next: () => this.saved.emit(),
        error: (err) => this.handleApiError(err),
      });
    } else {
      this.movieService.addMovie(payload).subscribe({
        next: () => this.saved.emit(),
        error: (err) => this.handleApiError(err),
      });
    }
  }

  /**
   * Converts an API error into form-level and field-level messages.
   * @param err Error returned by the movie API.
   */
  private handleApiError(err: any) {
    const parsed = parseApiError(err);
    this.errorMessage.set(parsed.message);
    this.fieldErrors.set(parsed.fields);
  }
}

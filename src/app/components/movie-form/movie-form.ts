import { Component, WritableSignal, computed, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MovieService } from '../../services/movie-service';
import { parseApiError } from '../../utils/api-error';

@Component({
  selector: 'app-movie-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './movie-form.html',
  styleUrl: './movie-form.css'
})
export class MovieForm {
  private movieService = inject(MovieService);

  movie = input<any>(null);
  saved = output<void>();
  cancelled = output<void>();

  isEditMode = computed(() => !!this.movie()?._id);
  errorMessage = signal('');
  fieldErrors = signal<string[]>([]);


  title = '';
  overview = '';
  release_year: number | null = null;
  runtime: number | null = null;

  budget: number | null = 0;
  revenue: number | null = 0;
  popularity: number | null = 0;
  tmdb_rating: number | null = 0;
  vote_count: number | null = 0;


  genres = signal<string[]>([]);
  keywords = signal<string[]>([]);
  productionCompanies = signal<string[]>([]);
  directors = signal<string[]>([]);

  
  cast = signal<{ name: string; character: string }[]>([]);

  private existingFlags: any = {};


  newGenre = '';
  newKeyword = '';
  newCompany = '';
  newDirector = '';
  newActorName = '';
  newCharacterName = '';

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
          (m.directors || []).map((d: any) => (typeof d === 'string' ? d : d.name))
        );
        this.productionCompanies.set(
          (m.production_companies || []).map((c: any) => (typeof c === 'string' ? c : c.name))
        );
        this.cast.set(
          (m.cast || []).map((member: any) => ({
            name: member.name || '',
            character: member.character || ''
          }))
        );

        this.existingFlags = m.flags || {};
      }
    });
  }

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

  private addItem(list: WritableSignal<string[]>, value: string, clearFn: () => void) {
    const trimmed = value.trim();
    if (trimmed && !list().includes(trimmed)) {
      list.update(items => [...items, trimmed]);
    }
    clearFn();
  }

  removeItem(list: WritableSignal<any[]>, index: number) {
    list.update(items => items.filter((_, i) => i !== index));
  }

  addCastMember() {
    const name = this.newActorName.trim();
    const character = this.newCharacterName.trim();
    if (name && character) {
      this.cast.update(items => [...items, { name, character }]);
      this.newActorName = '';
      this.newCharacterName = '';
    }
  }

  onCancel() {
    this.cancelled.emit();
  }

  onSubmit() {
    this.errorMessage.set('');
    this.fieldErrors.set([]);

    const payload: any = {
      title: this.title.trim(),
      overview: this.overview.trim(),
      release_year: Number(this.release_year),
      runtime: Number(this.runtime),
      production_companies: this.productionCompanies().map(name => ({ name })),
      genres: this.genres(),
      keywords: this.keywords(),
      directors: this.directors().map(name => ({ name })),
      cast: this.cast(),
      statistics: {
        budget: Number(this.budget ?? 0),
        revenue: Number(this.revenue ?? 0),
        popularity: Number(this.popularity ?? 0),
        tmdb_rating: Number(this.tmdb_rating ?? 0),
        vote_count: Number(this.vote_count ?? 0)
      },
      flags: this.existingFlags
    };

    if (this.isEditMode()) {
      this.movieService.editMovie(this.movie()._id, payload).subscribe({
        next: () => this.saved.emit(),
        error: (err) => this.handleApiError(err)
      });
    } else {
      this.movieService.addMovie(payload).subscribe({
        next: () => this.saved.emit(),
        error: (err) => this.handleApiError(err)
      });
    }
  }

 private handleApiError(err: any) {
  const parsed = parseApiError(err);
  this.errorMessage.set(parsed.message);
  this.fieldErrors.set(parsed.fields);
}
}
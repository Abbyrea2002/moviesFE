import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Reviews } from './reviews';
import { ReviewService } from '../../services/review-service';
import { AuthService } from '../../services/auth-service';

describe('Reviews', () => {
  let component: Reviews;
  let fixture: ComponentFixture<Reviews>;
  let reviewService: {
    addReview: ReturnType<typeof vi.fn>;
    getAllReviews: ReturnType<typeof vi.fn>;
    editReview: ReturnType<typeof vi.fn>;
    deleteReview: ReturnType<typeof vi.fn>;
  };
  let authService: { isLoggedIn: ReturnType<typeof vi.fn>; currentUser: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    reviewService = {
      addReview: vi.fn(() => of({ message: 'Review added.' })),
      getAllReviews: vi.fn(() => of({ results: [{ _id: 'review-id', username: 'Person' }] })),
      editReview: vi.fn(() => of({})),
      deleteReview: vi.fn(() => of({})),
    };
    authService = {
      isLoggedIn: vi.fn(() => true),
      currentUser: vi.fn(() => 'Person'),
    };
    TestBed.overrideComponent(Reviews, {
      set: {
        providers: [{ provide: ReviewService, useValue: reviewService }],
      },
    });
    await TestBed.configureTestingModule({
      imports: [Reviews],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: AuthService, useValue: authService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Reviews);
    component = fixture.componentInstance;
    component.movieId = 'movie-id';
    fixture.detectChanges();
  });

  it('initializes review forms and loads the supplied movie reviews', () => {
    expect(reviewService.getAllReviews).toHaveBeenCalledWith('movie-id', 1, 1000);
    expect(component.review_list()).toEqual([{ _id: 'review-id', username: 'Person' }]);
    expect(component.reviewForm.invalid).toBe(true);
    expect(component.editForm.invalid).toBe(true);
  });

  it('does not submit an invalid review and submits valid form data', () => {
    component.onSubmit();
    expect(reviewService.addReview).not.toHaveBeenCalled();
    expect(component.isInvalid('comment')).toBe(true);

    component.reviewForm.setValue({ comment: 'Great film!', stars: 4 });
    component.onSubmit();

    expect(reviewService.addReview).toHaveBeenCalledWith('movie-id', {
      comment: 'Great film!',
      stars: 4,
    });
    expect(component.successMessage()).toBe('Review added.');
    expect(component.submitting()).toBe(false);
  });

  it('shows API errors when a review cannot be submitted', () => {
    reviewService.addReview.mockReturnValue(
      throwError(() => ({ status: 400, error: { error: 'Invalid review', fields: ['comment'] } })),
    );
    component.reviewForm.setValue({ comment: 'Good film!', stars: 5 });
    component.onSubmit();

    expect(component.errorMessage()).toBe('Invalid review');
    expect(component.fieldErrors()).toEqual(['comment']);
    expect(component.submitting()).toBe(false);
  });

  it('edits reviews and rejects invalid edit forms', () => {
    component.startEdit({ _id: 'review-id', comment: 'Original', stars: 3 });
    expect(component.editForm.value).toEqual({ comment: 'Original', stars: 3 });
    component.editForm.setValue({ comment: '', stars: null });
    component.saveEdit('review-id');
    expect(reviewService.editReview).not.toHaveBeenCalled();

    component.editForm.setValue({ comment: 'Updated review', stars: 5 });
    component.saveEdit('review-id');

    expect(reviewService.editReview).toHaveBeenCalledWith('movie-id', 'review-id', {
      comment: 'Updated review',
      stars: 5,
    });
    expect(component.editingReviewId()).toBeNull();
    expect(component.savingEdit()).toBe(false);
  });

  it('handles delete confirmation and determines review ownership', () => {
    component.promptDelete('review-id');
    expect(component.confirmingDeleteId()).toBe('review-id');
    component.cancelDelete();
    expect(component.confirmingDeleteId()).toBeNull();

    component.confirmDelete('review-id');
    expect(reviewService.deleteReview).toHaveBeenCalledWith('movie-id', 'review-id');
    expect(component.deletingReviewId()).toBeNull();

    expect(component.canModifyReview({ username: ' person ' })).toBe(true);
    expect(component.canModifyReview({ username: 'other' })).toBe(false);
    authService.isLoggedIn.mockReturnValue(false);
    expect(component.canModifyReview({ username: 'Person' })).toBe(false);
  });
});

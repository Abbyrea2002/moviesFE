import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ReviewService } from '../../services/review-service';
import { parseApiError } from '../../utils/api-error';
import { AuthService } from '../../services/auth-service';

/** Displays movie reviews and supports creating, editing, and deleting them. */
@Component({
  imports: [CommonModule, ReactiveFormsModule],
  providers: [ReviewService],
  selector: 'app-reviews',
  styleUrl: './reviews.css',
  templateUrl: './reviews.html',
})
export class Reviews implements OnInit {
  /** @description Movie identifier used for review requests. */
  @Input() movieId = '';
  /** @description Initial review list supplied by the parent component. */
  @Input() initialReviews: any[] = [];

  /** @description Reviews currently displayed for the movie. */
  review_list = signal<any[]>([]);

  /** @description Whether a new review request is being submitted. */
  submitting = signal<boolean>(false);
  /** @description Error message for adding or loading reviews. */
  errorMessage = signal<string>('');
  /** @description Validation errors returned for a new review. */
  fieldErrors = signal<string[]>([]);
  /** @description Success message after creating a review. */
  successMessage = signal<string>('');

  /** @description Identifier of the review currently being edited. */
  editingReviewId = signal<string | null>(null);
  /** @description Whether a review edit request is in progress. */
  savingEdit = signal<boolean>(false);
  /** @description Identifier of the review awaiting delete confirmation. */
  confirmingDeleteId = signal<string | null>(null);
  /** @description Identifier of the review currently being deleted. */
  deletingReviewId = signal<string | null>(null);
  /** @description Error details associated with a review action. */
  reviewActionError = signal<{ reviewId: string; message: string; fields: string[] } | null>(null);

  /** @description Form group used to create reviews. */
  reviewForm!: FormGroup;
  /** @description Form group used to edit reviews. */
  editForm!: FormGroup;

  /** @description Form builder used to construct review forms. */
  private formBuilder = inject(FormBuilder);
  /** @description Service used to retrieve and mutate reviews. */
  private reviewService = inject(ReviewService);
  /** @description Authentication state used to determine review ownership. */
  private authService = inject(AuthService);

  /** Initializes review forms and loads existing reviews for the movie. */
  ngOnInit(): void {
    this.review_list.set(this.initialReviews || []);

    this.reviewForm = this.formBuilder.group({
      comment: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
      stars: [null, [Validators.required, Validators.min(1), Validators.max(5)]],
    });

    this.editForm = this.formBuilder.group({
      comment: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
      stars: [null, [Validators.required, Validators.min(1), Validators.max(5)]],
    });

    if (this.movieId) {
      this.getReviews();
    }
  }

  /** Validates and submits a new review. */
  onSubmit(): void {
    this.reviewForm.markAllAsTouched();
    if (this.reviewForm.invalid) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.fieldErrors.set([]);
    this.successMessage.set('');

    this.reviewService.addReview(this.movieId, this.reviewForm.value).subscribe({
      next: (response: any) => {
        this.reviewForm.reset({ comment: '', stars: null });
        this.submitting.set(false);
        this.successMessage.set(response?.message || 'Review added successfully.');
        this.getReviews();
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        const parsed = parseApiError(err);
        this.errorMessage.set(parsed.message);
        this.fieldErrors.set(parsed.fields);
      },
    });
  }

  /** Loads the first page of reviews for the current movie. */
  getReviews(): void {
    this.reviewService.getAllReviews(this.movieId, 1, 1000).subscribe({
      next: (response: any) => {
        this.review_list.set(response.results || []);
      },
      error: (err: HttpErrorResponse) => {
        if (this.review_list().length === 0) {
          const parsed = parseApiError(err);
          this.errorMessage.set(parsed.message);
          this.fieldErrors.set(parsed.fields);
        }
      },
    });
  }

  /**
   * Opens a review for editing and populates the edit form.
   * @param review Review record to edit.
   */
  startEdit(review: any): void {
    this.confirmingDeleteId.set(null);
    this.reviewActionError.set(null);
    this.editingReviewId.set(review._id);
    this.editForm.reset({
      comment: review.comment ?? '',
      stars: review.stars ?? null,
    });
  }

  /** Cancels review editing and clears action errors. */
  cancelEdit(): void {
    this.editingReviewId.set(null);
    this.reviewActionError.set(null);
  }

  /**
   * Validates and saves the edit form for the selected review.
   * @param reviewId Identifier of the review to update.
   */
  saveEdit(reviewId: string): void {
    this.editForm.markAllAsTouched();
    if (this.editForm.invalid) {
      return;
    }

    this.savingEdit.set(true);
    this.reviewActionError.set(null);

    this.reviewService.editReview(this.movieId, reviewId, this.editForm.value).subscribe({
      next: () => {
        this.savingEdit.set(false);
        this.editingReviewId.set(null);
        this.getReviews();
      },
      error: (err: HttpErrorResponse) => {
        this.savingEdit.set(false);
        const parsed = parseApiError(err);
        this.reviewActionError.set({
          reviewId,
          message: parsed.message,
          fields: parsed.fields,
        });
      },
    });
  }

  /**
   * Opens the delete confirmation prompt for a review.
   * @param reviewId Identifier of the review to delete.
   */
  promptDelete(reviewId: string): void {
    this.editingReviewId.set(null);
    this.reviewActionError.set(null);
    this.confirmingDeleteId.set(reviewId);
  }

  /** Cancels the pending review deletion. */
  cancelDelete(): void {
    this.confirmingDeleteId.set(null);
    this.reviewActionError.set(null);
  }

  /**
   * Deletes a review and reloads the list when the request succeeds.
   * @param reviewId Identifier of the review to delete.
   */
  confirmDelete(reviewId: string): void {
    this.deletingReviewId.set(reviewId);
    this.reviewActionError.set(null);

    this.reviewService.deleteReview(this.movieId, reviewId).subscribe({
      next: () => {
        this.deletingReviewId.set(null);
        this.confirmingDeleteId.set(null);
        this.getReviews();
      },
      error: (err: HttpErrorResponse) => {
        this.deletingReviewId.set(null);
        this.confirmingDeleteId.set(null);
        const parsed = parseApiError(err);
        this.reviewActionError.set({
          reviewId,
          message: parsed.message,
          fields: parsed.fields,
        });
      },
    });
  }

  /** Clears the error associated with a review action. */
  clearReviewActionError(): void {
    this.reviewActionError.set(null);
  }

  /**
   * Checks whether a review form control is invalid and has been touched.
   * @param control Review form control name.
   * @returns Whether the control should display validation feedback.
   */
  isInvalid(control: 'comment' | 'stars'): boolean {
    const formControl = this.reviewForm.controls[control];
    return formControl.invalid && formControl.touched;
  }

  /**
   * Checks whether an edit form control is invalid and has been touched.
   * @param control Edit form control name.
   * @returns Whether the control should display validation feedback.
   */
  isEditInvalid(control: 'comment' | 'stars'): boolean {
    const formControl = this.editForm.controls[control];
    return formControl.invalid && formControl.touched;
  }

  /**
   * Determines whether the current user owns the supplied review.
   * @param review Review record to check.
   * @returns Whether the signed-in user may modify the review.
   */
  canModifyReview(review: any): boolean {
    if (!this.authService.isLoggedIn()) return false;
    return (
      this.authService.currentUser().trim().toLowerCase() ===
      (review?.username || '').trim().toLowerCase()
    );
  }
}

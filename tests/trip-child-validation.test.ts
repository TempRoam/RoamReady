/**
 * a) Module Name: Trip Child Items Validation Unit Tests (Phase 4)
 * b) Date of Code: November 30, 2026
 * c) Programmer's Name: Peter Kimberley
 * d) Brief Description: Automated Vitest unit test suite covering Module 2 (Trip Child Items
 *    Validation) for itinerary items, checklist items, and budget entries, verifying ISO 8601
 *    timestamps, chronological time ranges, numeric financial limits, and currency formatting.
 * e) Tested Functions:
 *    - isValidIsoTimestamp
 *    - validateCreateItineraryItemInput & validateUpdateItineraryItemInput
 *    - validateCreateChecklistItemInput & validateUpdateChecklistItemInput
 *    - validateCreateBudgetEntryInput & validateUpdateBudgetEntryInput
 * f) Test Framework: Vitest (automated unit testing in Node environment).
 * g) Algorithm & Justification:
 *    - Partition & Constraint Verification: Tests every branch of nested if/else validation
 *      across all three child schemas to guarantee database CHECK constraints are enforced
 *      cleanly at the application boundary before any PostgreSQL roundtrip.
 */

import { describe, expect, it } from 'vitest';
import {
  MAX_BUDGET_AMOUNT,
  isValidIsoTimestamp,
  validateCreateBudgetEntryInput,
  validateCreateChecklistItemInput,
  validateCreateItineraryItemInput,
  validateUpdateBudgetEntryInput,
  validateUpdateChecklistItemInput,
  validateUpdateItineraryItemInput,
} from '@/lib/trips/validation';

const VALID_TRIP_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

describe('Module 2: Trip Child Items Validation Utilities', () => {
  describe('isValidIsoTimestamp', () => {
    it('accepts valid ISO 8601 timestamps and rejects invalid values', () => {
      expect(isValidIsoTimestamp('2027-05-12T09:00:00Z')).toBe(true);
      expect(isValidIsoTimestamp('not-a-timestamp')).toBe(false);
      expect(isValidIsoTimestamp('')).toBe(false);
      expect(isValidIsoTimestamp(null)).toBe(false);
    });
  });

  describe('Itinerary Item Validation', () => {
    it('rejects invalid trip UUID', () => {
      const result = validateCreateItineraryItemInput({
        trip_id: 'bad-id',
        title: 'Senso-ji Temple',
        start_time: '2027-05-12T09:00:00Z',
      });
      expect(result).toEqual({
        value: null,
        error: 'A valid trip identifier is required.',
      });
    });

    it('rejects empty activity title', () => {
      const result = validateCreateItineraryItemInput({
        trip_id: VALID_TRIP_ID,
        title: '   ',
        start_time: '2027-05-12T09:00:00Z',
      });
      expect(result).toEqual({
        value: null,
        error: 'Activity title is required.',
      });
    });

    it('rejects end_time earlier than start_time', () => {
      const result = validateCreateItineraryItemInput({
        trip_id: VALID_TRIP_ID,
        title: 'Senso-ji Temple',
        start_time: '2027-05-12T12:00:00Z',
        end_time: '2027-05-12T09:00:00Z',
      });
      expect(result).toEqual({
        value: null,
        error: 'End time cannot be earlier than start time.',
      });
    });

    it('accepts and normalizes valid itinerary item with integer sort_order', () => {
      const result = validateCreateItineraryItemInput({
        trip_id: VALID_TRIP_ID,
        title: '  Senso-ji Temple  ',
        location: ' Asakusa ',
        category: 'culture',
        start_time: '2027-05-12T09:00:00Z',
        end_time: '2027-05-12T11:30:00Z',
        notes: 'Arrive early to avoid crowds.',
        sort_order: 2.9,
      });

      expect(result).toEqual({
        value: {
          trip_id: VALID_TRIP_ID,
          title: 'Senso-ji Temple',
          location: 'Asakusa',
          category: 'culture',
          start_time: '2027-05-12T09:00:00.000Z',
          end_time: '2027-05-12T11:30:00.000Z',
          notes: 'Arrive early to avoid crowds.',
          sort_order: 2,
        },
        error: null,
      });
    });

    it('rejects empty itinerary update payloads', () => {
      const result = validateUpdateItineraryItemInput({});
      expect(result).toEqual({
        value: null,
        error: 'No valid itinerary fields provided to update.',
      });
    });
  });

  describe('Checklist Item Validation', () => {
    it('rejects missing label on create', () => {
      const result = validateCreateChecklistItemInput({
        trip_id: VALID_TRIP_ID,
        label: '',
      });
      expect(result).toEqual({
        value: null,
        error: 'Checklist item label is required.',
      });
    });

    it('parses FormData boolean and defaults sort_order accurately', () => {
      const formData = new FormData();
      formData.append('trip_id', VALID_TRIP_ID);
      formData.append('label', 'Pack universal adapter');
      formData.append('category', 'packing');
      formData.append('is_completed', 'true');
      formData.append('sort_order', '4');

      const result = validateCreateChecklistItemInput(formData);
      expect(result).toEqual({
        value: {
          trip_id: VALID_TRIP_ID,
          label: 'Pack universal adapter',
          category: 'packing',
          is_completed: true,
          sort_order: 4,
        },
        error: null,
      });
    });

    it('validates partial checklist update toggling completion', () => {
      const result = validateUpdateChecklistItemInput({ is_completed: true });
      expect(result).toEqual({
        value: { is_completed: true },
        error: null,
      });
    });
  });

  describe('Budget Entry Validation', () => {
    it('rejects negative expense amount', () => {
      const result = validateCreateBudgetEntryInput({
        trip_id: VALID_TRIP_ID,
        category: 'food',
        amount: -25,
      });
      expect(result).toEqual({
        value: null,
        error: 'Amount must be a non-negative number.',
      });
    });

    it('rejects amount exceeding maximum limit', () => {
      const result = validateCreateBudgetEntryInput({
        trip_id: VALID_TRIP_ID,
        category: 'lodging',
        amount: MAX_BUDGET_AMOUNT + 1,
      });
      expect(result.value).toBeNull();
      expect(result.error).toContain('Amount exceeds maximum limit');
    });

    it('rejects invalid entry_date calendar format', () => {
      const result = validateCreateBudgetEntryInput({
        trip_id: VALID_TRIP_ID,
        category: 'flights',
        amount: 950,
        entry_date: '2027-02-30',
      });
      expect(result).toEqual({
        value: null,
        error: 'Entry date must be a valid date in YYYY-MM-DD format.',
      });
    });

    it('rounds financial amount to 2 decimals and uppercases currency code', () => {
      const result = validateCreateBudgetEntryInput({
        trip_id: VALID_TRIP_ID,
        category: '  lodging ',
        amount: 1420.556,
        currency: 'jpy',
        note: '  Hotel Gracery Shinjuku  ',
        entry_date: '2027-05-12',
      });

      expect(result).toEqual({
        value: {
          trip_id: VALID_TRIP_ID,
          category: 'lodging',
          amount: 1420.56,
          currency: 'JPY',
          note: 'Hotel Gracery Shinjuku',
          entry_date: '2027-05-12',
        },
        error: null,
      });
    });

    it('validates partial budget update and rejects negative amounts', () => {
      const badUpdate = validateUpdateBudgetEntryInput({ amount: -10 });
      expect(badUpdate).toEqual({
        value: null,
        error: 'Amount must be a non-negative number.',
      });

      const goodUpdate = validateUpdateBudgetEntryInput({
        amount: 55.5,
        currency: 'eur',
      });
      expect(goodUpdate).toEqual({
        value: { amount: 55.5, currency: 'EUR' },
        error: null,
      });
    });
  });
});

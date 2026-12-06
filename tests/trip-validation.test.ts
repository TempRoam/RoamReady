/**
 * a) Module Name: Trip Input Validation Unit Tests (Phase 4)
 * b) Date of Code: November 30, 2026
 * c) Programmer's Name: Peter Kimberley
 * d) Brief Description: Automated Vitest unit test suite covering Module 1 (Trip Validation)
 *    including UUID format checks, real calendar date validation, FormData extraction loops,
 *    all 9 Independent Paths of validateCreateTripInput, and partial update validation.
 * e) Tested Functions:
 *    - isValidUuid
 *    - isValidDateString
 *    - validateCreateTripInput (Independent Path Testing: Paths 1-9)
 *    - validateUpdateTripInput
 * f) Test Framework: Vitest (automated unit testing in Node environment).
 * g) Algorithm & Justification:
 *    - Basis Path & Boundary Value Testing: Exercises every predicate branch (V(G) = 9)
 *      of validateCreateTripInput alongside calendar edge cases (e.g., leap years, Feb 30)
 *      and FormData loop parsing to guarantee deterministic server-side input protection.
 */

import { describe, expect, it } from 'vitest';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_DESTINATION_LENGTH,
  MAX_TITLE_LENGTH,
  isValidDateString,
  isValidUuid,
  validateCreateTripInput,
  validateUpdateTripInput,
} from '@/lib/trips/validation';

describe('Module 1: Trip Validation Utilities', () => {
  describe('isValidUuid', () => {
    it('accepts a valid lowercase and uppercase UUID', () => {
      expect(isValidUuid('d15254cc-b80f-4e69-b3af-607ce6e28ae3')).toBe(true);
      expect(isValidUuid('  D15254CC-B80F-4E69-B3AF-607CE6E28AE3  ')).toBe(true);
    });

    it('rejects malformed strings, null, and undefined', () => {
      expect(isValidUuid('not-a-uuid')).toBe(false);
      expect(isValidUuid('')).toBe(false);
      expect(isValidUuid(null)).toBe(false);
      expect(isValidUuid(undefined)).toBe(false);
    });
  });

  describe('isValidDateString', () => {
    it('accepts valid calendar dates including leap day', () => {
      expect(isValidDateString('2027-05-12')).toBe(true);
      expect(isValidDateString('2028-02-29')).toBe(true);
    });

    it('rejects impossible calendar dates and invalid formats', () => {
      expect(isValidDateString('2026-02-30')).toBe(false);
      expect(isValidDateString('2027-02-29')).toBe(false);
      expect(isValidDateString('05/12/2027')).toBe(false);
      expect(isValidDateString('2027-13-01')).toBe(false);
    });
  });

  describe('validateCreateTripInput — Independent Paths (V(G) = 9)', () => {
    it('Path 1: rejects empty or whitespace-only title', () => {
      const result = validateCreateTripInput({
        title: '   ',
        destination: 'Tokyo, Japan',
      });
      expect(result).toEqual({ value: null, error: 'Trip title is required.' });
    });

    it('Path 2: rejects title exceeding 120 characters', () => {
      const result = validateCreateTripInput({
        title: 'A'.repeat(MAX_TITLE_LENGTH + 1),
        destination: 'Tokyo, Japan',
      });
      expect(result).toEqual({
        value: null,
        error: `Trip title must be ${MAX_TITLE_LENGTH} characters or fewer.`,
      });
    });

    it('Path 3: rejects empty or whitespace-only destination', () => {
      const result = validateCreateTripInput({
        title: 'Tokyo Spring Adventure',
        destination: '',
      });
      expect(result).toEqual({ value: null, error: 'Destination is required.' });
    });

    it('Path 4: rejects destination exceeding 150 characters', () => {
      const result = validateCreateTripInput({
        title: 'Tokyo Spring Adventure',
        destination: 'B'.repeat(MAX_DESTINATION_LENGTH + 1),
      });
      expect(result).toEqual({
        value: null,
        error: `Destination must be ${MAX_DESTINATION_LENGTH} characters or fewer.`,
      });
    });

    it('Path 5: rejects description exceeding 2000 characters', () => {
      const result = validateCreateTripInput({
        title: 'Tokyo Spring Adventure',
        destination: 'Tokyo, Japan',
        description: 'C'.repeat(MAX_DESCRIPTION_LENGTH + 1),
      });
      expect(result).toEqual({
        value: null,
        error: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`,
      });
    });

    it('Path 6: rejects invalid start_date calendar value', () => {
      const result = validateCreateTripInput({
        title: 'Tokyo Spring Adventure',
        destination: 'Tokyo, Japan',
        start_date: '2026-02-30',
        end_date: '2026-03-05',
      });
      expect(result).toEqual({
        value: null,
        error: 'Start date must be a valid date in YYYY-MM-DD format.',
      });
    });

    it('Path 7: rejects invalid end_date format', () => {
      const result = validateCreateTripInput({
        title: 'Tokyo Spring Adventure',
        destination: 'Tokyo, Japan',
        start_date: '2027-05-12',
        end_date: '16-05-2027',
      });
      expect(result).toEqual({
        value: null,
        error: 'End date must be a valid date in YYYY-MM-DD format.',
      });
    });

    it('Path 8: rejects end_date earlier than start_date', () => {
      const result = validateCreateTripInput({
        title: 'Tokyo Spring Adventure',
        destination: 'Tokyo, Japan',
        start_date: '2027-05-16',
        end_date: '2027-05-12',
      });
      expect(result).toEqual({
        value: null,
        error: 'End date cannot be earlier than start date.',
      });
    });

    it('Path 9: accepts and normalizes a valid trip object', () => {
      const result = validateCreateTripInput({
        title: '  Tokyo Spring Adventure  ',
        destination: '  Tokyo, Japan ',
        start_date: '2027-05-12',
        end_date: '2027-05-16',
        description: '  Cherry blossom season trip  ',
      });
      expect(result).toEqual({
        value: {
          title: 'Tokyo Spring Adventure',
          destination: 'Tokyo, Japan',
          start_date: '2027-05-12',
          end_date: '2027-05-16',
          description: 'Cherry blossom season trip',
        },
        error: null,
      });
    });

    it('extracts and validates fields accurately from FormData loop', () => {
      const formData = new FormData();
      formData.append('title', 'Paris Getaway');
      formData.append('destination', 'Paris, France');
      formData.append('start_date', '2027-06-01');
      formData.append('end_date', '2027-06-08');
      formData.append('description', '   ');

      const result = validateCreateTripInput(formData);
      expect(result).toEqual({
        value: {
          title: 'Paris Getaway',
          destination: 'Paris, France',
          start_date: '2027-06-01',
          end_date: '2027-06-08',
          description: null,
        },
        error: null,
      });
    });
  });

  describe('validateUpdateTripInput', () => {
    it('rejects empty update payloads with no valid fields', () => {
      const result = validateUpdateTripInput({});
      expect(result).toEqual({
        value: null,
        error: 'No valid trip fields were provided to update.',
      });
    });

    it('rejects empty title during partial update', () => {
      const result = validateUpdateTripInput({ title: '   ' });
      expect(result).toEqual({
        value: null,
        error: 'Trip title cannot be empty.',
      });
    });

    it('accepts valid partial update of destination and dates', () => {
      const result = validateUpdateTripInput({
        destination: 'Kyoto, Japan',
        start_date: '2027-05-12',
        end_date: '2027-05-18',
      });
      expect(result).toEqual({
        value: {
          destination: 'Kyoto, Japan',
          start_date: '2027-05-12',
          end_date: '2027-05-18',
        },
        error: null,
      });
    });
  });
});

/**
 * Hooks Index
 *
 * Re-exports all custom hooks for easy importing.
 * Import from this file for cleaner imports:
 *
 * @example
 * import { useApi, useProfiles, useSkills } from '@hooks';
 */

export { default as useApi } from './useApi';

export { default as useProfiles } from './useProfiles';

export { default as useSkills } from './useSkills';

export { default as useJobOffer } from './useJobOffer';

export { default as useLoading, useComponentLoading } from './useLoading';

/**
 * Shared by Project and Subscription (V4 ADR-002 / ADR-025) — both distinguish
 * an individual-owned resource from a company-owned one using the same vocabulary.
 */
export enum OwnerType {
  INDIVIDUAL = 'individual',
  COMPANY = 'company',
}

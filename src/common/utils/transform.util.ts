/** Transformer class-transformer: trim bila string, selain itu biarkan apa adanya. */
export const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Transformer query boolean: 'true' / '1' / true → true. */
export const toBoolean = ({ value }: { value: unknown }): boolean =>
  value === true || value === 'true' || value === '1';

/** Transformer email: trim + huruf kecil. */
export const trimLower = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

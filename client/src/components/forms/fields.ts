import type { Ref } from '@ums/shared';
import { fromLocalInput } from '@/lib/format';

export type FormValues = Record<string, any>;

export type FieldKind =
  | 'text'
  | 'textarea'
  /** Sent with its first value and never shown. */
  | 'hidden'
  | 'email'
  | 'number'
  | 'date'
  | 'datetime'
  | 'time'
  | 'select'
  | 'multi'
  | 'days'
  | 'periods'
  | 'meetings'
  | 'slots'
  | 'marks';

export interface FieldDef {
  name: string;
  label: string;
  kind: FieldKind;
  hint?: string;
  placeholder?: string;
  isOptional?: boolean;
  /** Fixed choices for a select. */
  options?: Ref[];
  /** API path that returns the choices for a select or a multi-select. */
  optionsPath?: string;
  /** Uses the full width of a two-column form. */
  isWide?: boolean;
  /** Shows and sends the field only while this is true. */
  showIf?: (values: FormValues) => boolean;
}

/** An empty number input becomes null, so the server can ask for a number. */
export const toNumber = (value: unknown) => (value === '' || value === null ? null : Number(value));

/** Turns the text of the inputs into the types that the API expects. */
export function toRequestBody(fields: FieldDef[], values: FormValues): FormValues {
  return Object.fromEntries(
    fields.map(({ name, kind, isOptional }) => {
      const value = values[name];
      if (kind === 'number') return [name, toNumber(value)];
      if ((kind === 'select' || kind === 'date') && isOptional) return [name, value || null];
      if (kind === 'marks') {
        return [name, (value as FormValues[]).map((part) => ({ ...part, max: toNumber(part.max) }))];
      }
      if (kind === 'datetime') return [name, fromLocalInput(value)];
      if (kind === 'meetings') {
        return [
          name,
          (value as FormValues[]).map((item) => ({
            ...item,
            perWeek: toNumber(item.perWeek),
            length: toNumber(item.length),
          })),
        ];
      }
      return [name, value];
    }),
  );
}

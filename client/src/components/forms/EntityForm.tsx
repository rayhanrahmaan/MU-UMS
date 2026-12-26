import { useState, type FormEvent } from 'react';
import { useQueries } from '@tanstack/react-query';
import {
  AlignLeft,
  Calendar,
  CalendarClock,
  Clock,
  Hash,
  List,
  Mail,
  TextCursorInput,
  type LucideIcon,
} from 'lucide-react';
import type { Ref } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Field, FieldMessage } from '@/components/ui/Field';
import { MainButton } from '@/components/ui/MainButton';
import { ErrorState, FormError, LoadingRows } from '@/components/ui/States';
import { api, ApiError, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { toRequestBody, type FieldDef, type FormValues } from './fields';
import { DaysEditor, MarksEditor, MeetingsEditor, MultiSelect, PeriodsEditor } from './listEditors';
import { SlotsEditor } from './SlotsEditor';

interface EntityFormProps {
  fields: FieldDef[];
  initial: FormValues;
  saveLabel: string;
  onSave: (body: FormValues) => Promise<void>;
  onCancel: () => void;
}

const inputTypes = {
  text: 'text',
  hidden: 'hidden',
  email: 'email',
  number: 'number',
  date: 'date',
  datetime: 'datetime-local',
  time: 'time',
} as const;

const kindIcons: Record<Exclude<keyof typeof inputTypes, 'hidden'> | 'select' | 'textarea', LucideIcon> = {
  text: TextCursorInput,
  textarea: AlignLeft,
  email: Mail,
  number: Hash,
  date: Calendar,
  datetime: CalendarClock,
  time: Clock,
  select: List,
};

/** Finds the message for a field. Messages for list items show on the list itself. */
function errorFor(name: string, errors: Record<string, string>): string | undefined {
  if (errors[name]) return errors[name];
  const nested = Object.entries(errors).find(([path]) => path.startsWith(`${name}.`));
  if (!nested) return undefined;
  const position = Number(nested[0].split('.')[1]);
  return Number.isInteger(position) ? `Row ${position + 1}: ${nested[1]}` : nested[1];
}

export function EntityForm({ fields: allFields, initial, saveLabel, onSave, onCancel }: EntityFormProps) {
  const [values, setValues] = useState(initial);
  const fields = allFields.filter((field) => !field.showIf || field.showIf(values));
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Also the hidden fields, so that a choice in the form does not bring back the loading state.
  const sources = allFields.filter((field) => field.optionsPath);
  const optionQueries = useQueries({
    queries: sources.map((field) => ({
      queryKey: ['options', field.optionsPath],
      queryFn: () => api<Ref[]>(field.optionsPath!),
    })),
  });
  const failed = optionQueries.find((query) => query.isError);
  if (failed) {
    return <ErrorState error={failed.error} onRetry={() => optionQueries.forEach((query) => void query.refetch())} />;
  }
  if (optionQueries.some((query) => query.isPending)) return <LoadingRows rows={3} />;

  const optionsFor = (field: FieldDef): Ref[] =>
    field.options ?? optionQueries[sources.indexOf(field)]?.data ?? [];

  const errors = error instanceof ApiError ? error.fields : {};
  const hasFieldError = fields.some((field) => errorFor(field.name, errors));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);
    try {
      await onSave(toRequestBody(fields, values));
    } catch (problem) {
      setError(problem);
      setIsBusy(false);
    }
  }

  function renderField(field: FieldDef) {
    const { name, label, kind, hint, isOptional, placeholder } = field;
    const message = errorFor(name, errors);
    const set = (value: unknown) => setValues((current) => ({ ...current, [name]: value }));

    if (kind === 'hidden') return null;
    if (
      kind === 'multi' ||
      kind === 'days' ||
      kind === 'periods' ||
      kind === 'meetings' ||
      kind === 'slots' ||
      kind === 'marks'
    ) {
      return (
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-navy">
            {label}
            {isOptional && <span className="font-medium text-slate"> (optional)</span>}
          </legend>
          {kind === 'multi' && (
            <MultiSelect value={values[name]} onChange={set} options={optionsFor(field)} label={label.toLowerCase()} />
          )}
          {kind === 'days' && <DaysEditor value={values[name]} onChange={set} />}
          {kind === 'periods' && <PeriodsEditor value={values[name]} onChange={set} />}
          {kind === 'marks' && <MarksEditor value={values[name]} onChange={set} />}
          {kind === 'slots' && <SlotsEditor value={values[name]} onChange={set} />}
          {kind === 'meetings' && <MeetingsEditor value={values[name]} onChange={set} />}
          <FieldMessage error={message} hint={hint} />
        </fieldset>
      );
    }

    return (
      <Field label={label} icon={kindIcons[kind]} hint={hint} error={message} optional={isOptional}>
        {(control) =>
          kind === 'select' ? (
            <select {...control} required={!isOptional} value={values[name]} onChange={(event) => set(event.target.value)}>
              <option value="" disabled={!isOptional}>
                {isOptional ? (placeholder ?? 'None') : 'Choose one'}
              </option>
              {optionsFor(field).map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : kind === 'textarea' ? (
            <textarea
              {...control}
              rows={6}
              required={!isOptional}
              value={values[name]}
              onChange={(event) => set(event.target.value)}
            />
          ) : (
            <input
              {...control}
              type={inputTypes[kind]}
              step={kind === 'number' ? 'any' : undefined}
              required={!isOptional}
              placeholder={placeholder ?? control.placeholder}
              value={values[name] ?? ''}
              onChange={(event) => set(event.target.value)}
            />
          )
        }
      </Field>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
        {fields.filter(({ kind }) => kind !== 'hidden').map((field) => (
          <div key={field.name} className={cx('min-w-0', field.isWide && 'sm:col-span-2')}>
            {renderField(field)}
          </div>
        ))}
      </div>
      {error !== null && !hasFieldError && (
        <div className="mt-5">
          <FormError>{messageOf(error)}</FormError>
        </div>
      )}
      <div className="mt-4 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <Button variant="secondary" size="lg" onClick={onCancel}>
          Cancel
        </Button>
        <MainButton status={isBusy ? 'loading' : 'idle'} busyLabel="Saving" className="sm:w-64">
          {saveLabel}
        </MainButton>
      </div>
    </form>
  );
}

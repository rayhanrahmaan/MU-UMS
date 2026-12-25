import type { Model, PopulateOptions, Types } from 'mongoose';
import type { z } from 'zod';
import type { Page, Ref } from '@ums/shared';
import { conflict, invalidField, notFound } from '../../utils/errors';
import { escapeRegex } from '../../utils/validation';
import type { ListQuery } from './academics.schema';

type AnyModel = Model<any>;

export interface ResourceConfig<TSchema extends z.ZodType, TDto> {
  label: string;
  model: AnyModel;
  schema: TSchema;
  searchFields: string[];
  sort: Record<string, 1 | -1>;
  populate?: PopulateOptions[];
  /** Text shown for this record in select boxes. */
  optionLabel: (doc: any) => string;
  toDto: (doc: any) => TDto;
  /** Business rules that need the database. Can return extra fields to save. */
  prepare?: (input: z.output<TSchema>, id: string | null) => Promise<object | void>;
  /** Active records that would be left without a parent after archiving. */
  dependents?: { model: () => AnyModel; field: string; label: string }[];
  beforeArchive?: (doc: any) => void | Promise<void>;
}

/** The same list, create, update and archive behaviour for every academic record. */
export function createResource<TSchema extends z.ZodType, TDto>(config: ResourceConfig<TSchema, TDto>) {
  const { model, label, populate = [] } = config;

  async function findOne(id: string): Promise<TDto> {
    const doc = await model.findById(id).populate(populate).lean();
    if (!doc) throw notFound(label);
    return config.toDto(doc);
  }

  return {
    schema: config.schema,

    async list({ search, page, pageSize, archived }: ListQuery): Promise<Page<TDto>> {
      const filter: Record<string, unknown> = { isArchived: archived };
      if (search) {
        const pattern = new RegExp(escapeRegex(search), 'i');
        filter.$or = config.searchFields.map((field) => ({ [field]: pattern }));
      }
      const [docs, total] = await Promise.all([
        model
          .find(filter)
          .sort(config.sort)
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .populate(populate)
          .lean(),
        model.countDocuments(filter),
      ]);
      return { items: docs.map(config.toDto), total, page, pageSize };
    },

    async options(): Promise<Ref[]> {
      const docs = await model.find({ isArchived: false }).sort(config.sort).lean();
      return docs.map((doc: any) => ({ id: String(doc._id), label: config.optionLabel(doc) }));
    },

    async create(input: z.output<TSchema>): Promise<TDto> {
      const extra = await config.prepare?.(input, null);
      const doc = await model.create({ ...(input as object), ...extra });
      return findOne(String(doc._id));
    },

    async update(id: string, input: z.output<TSchema>): Promise<TDto> {
      if (!(await model.exists({ _id: id }))) throw notFound(label);
      const extra = await config.prepare?.(input, id);
      await model.updateOne({ _id: id }, { $set: { ...(input as object), ...extra } }, { runValidators: true });
      return findOne(id);
    },

    async setArchived(id: string, isArchived: boolean): Promise<TDto> {
      const doc = await model.findById(id).lean();
      if (!doc) throw notFound(label);
      if (isArchived) {
        await config.beforeArchive?.(doc);
        for (const dependent of config.dependents ?? []) {
          const count = await dependent.model().countDocuments({ [dependent.field]: id, isArchived: false });
          if (count > 0) throw conflict(`Archive its ${dependent.label} first. ${count} still in use`);
        }
      }
      await model.updateOne({ _id: id }, { $set: { isArchived } });
      return findOne(id);
    },
  };
}

export type Resource = ReturnType<typeof createResource<z.ZodType, unknown>>;

/** Checks that a chosen parent record exists and is not archived. */
export async function requireActive(model: AnyModel, id: string | Types.ObjectId, path: string, label: string) {
  if (!(await model.exists({ _id: id, isArchived: false }))) {
    throw invalidField(path, `Choose a ${label} that is not archived`);
  }
}

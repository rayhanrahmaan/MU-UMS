import type { RequestHandler } from 'express';
import { z } from 'zod';
import { idParams } from '../../utils/validation';
import { listQuery, registrationWindowSchema } from './academics.schema';
import * as service from './academics.service';
import type { Resource } from './resource';

const archiveBody = z.object({ isArchived: z.boolean() });

export function resourceController(resource: Resource) {
  const list: RequestHandler = async (req, res) => {
    res.json({ data: await resource.list(listQuery.parse(req.query)) });
  };
  const options: RequestHandler = async (_req, res) => {
    res.json({ data: await resource.options() });
  };
  const create: RequestHandler = async (req, res) => {
    res.status(201).json({ data: await resource.create(resource.schema.parse(req.body)) });
  };
  const update: RequestHandler = async (req, res) => {
    const { id } = idParams.parse(req.params);
    res.json({ data: await resource.update(id, resource.schema.parse(req.body)) });
  };
  const setArchived: RequestHandler = async (req, res) => {
    const { id } = idParams.parse(req.params);
    res.json({ data: await resource.setArchived(id, archiveBody.parse(req.body).isArchived) });
  };
  return { list, options, create, update, setArchived };
}

export const activeSemester: RequestHandler = async (_req, res) => {
  res.json({ data: await service.getActiveSemester() });
};

export const activateSemester: RequestHandler = async (req, res) => {
  res.json({ data: await service.activateSemester(idParams.parse(req.params).id) });
};

export const setRegistrationWindow: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  res.json({ data: await service.setRegistrationWindow(id, registrationWindowSchema.parse(req.body)) });
};

export const setupSummary: RequestHandler = async (_req, res) => {
  res.json({ data: await service.getSetupSummary() });
};

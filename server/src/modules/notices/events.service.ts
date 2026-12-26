import type { EventDto, ManagedEventDto } from '@ums/shared';
import { createResource } from '../academics/resource';
import { EventModel, type CampusEvent } from './event.model';
import { eventSchema } from './notices.schema';

export const toEventDto = ({ _id, title, startsAt, endsAt, place }: CampusEvent): EventDto => ({
  id: _id.toString(),
  title,
  startsAt: startsAt.toISOString(),
  endsAt: endsAt.toISOString(),
  place,
});

export const eventResource = createResource({
  label: 'Event',
  model: EventModel,
  schema: eventSchema,
  searchFields: ['title', 'place'],
  sort: { startsAt: -1 },
  optionLabel: (event: CampusEvent) => event.title,
  toDto: (event: CampusEvent): ManagedEventDto => ({
    ...toEventDto(event),
    isPublic: event.isPublic,
    isArchived: event.isArchived,
  }),
});

/** The next events for every signed-in user, public or not. */
export async function listUpcoming(): Promise<EventDto[]> {
  const events = await EventModel.find({ isArchived: false, endsAt: { $gt: new Date() } })
    .sort({ startsAt: 1 })
    .limit(10)
    .lean();
  return events.map(toEventDto);
}

import { model, Schema, type Types } from 'mongoose';

export interface CampusEvent {
  _id: Types.ObjectId;
  title: string;
  startsAt: Date;
  endsAt: Date;
  place: string;
  /** Public events also show on the login page. */
  isPublic: boolean;
  isArchived: boolean;
}

const eventSchema = new Schema<CampusEvent>(
  {
    title: { type: String, required: true, trim: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true, index: true },
    place: { type: String, required: true, trim: true },
    isPublic: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const EventModel = model<CampusEvent>('Event', eventSchema);

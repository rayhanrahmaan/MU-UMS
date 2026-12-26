import type { Types } from 'mongoose';
import { emptyCounts, type AttendanceCounts, type AttendanceStatus } from '@ums/shared';
import { AttendanceRecordModel } from './record.model';

/** Counts the statuses of each session with one query. */
export async function countBySession(sessions: Types.ObjectId[]): Promise<Map<string, AttendanceCounts>> {
  const rows = await AttendanceRecordModel.aggregate<{
    _id: { session: Types.ObjectId; status: AttendanceStatus };
    count: number;
  }>([
    { $match: { session: { $in: sessions } } },
    { $group: { _id: { session: '$session', status: '$status' }, count: { $sum: 1 } } },
  ]);
  const counts = new Map(sessions.map((id) => [id.toString(), emptyCounts()]));
  for (const { _id, count } of rows) counts.get(_id.session.toString())![_id.status] = count;
  return counts;
}

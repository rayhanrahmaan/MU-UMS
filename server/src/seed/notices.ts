import { createHash } from 'node:crypto';
import { Types } from 'mongoose';
import { DepartmentModel } from '../modules/academics/academics.models';
import { EventModel } from '../modules/notices/event.model';
import { NoticeModel } from '../modules/notices/notice.model';
import { UserModel } from '../modules/users/user.model';
import * as data from './data';

/** The same ID on every run. A demo record that you changed or archived is then found and left alone. */
const fixedId = (key: string) => new Types.ObjectId(createHash('sha256').update(`demo ${key}`).digest('hex').slice(0, 24));

export async function seedNotices(sectionIds: Map<string, Types.ObjectId>) {
  const [users, departments] = await Promise.all([
    UserModel.find({ loginId: { $in: data.notices.map((item) => item.author) } }, 'loginId').lean(),
    DepartmentModel.find({}, 'short').lean(),
  ]);
  for (const { key, author: loginId, department: short, section: name, daysAgo, daysLeft, ...notice } of data.notices) {
    const author = users.find((user) => user.loginId === loginId)?._id;
    const department = short ? departments.find((item) => item.short === short)?._id : null;
    const section = name ? sectionIds.get(name) : null;
    if (!author || department === undefined || section === undefined) continue;
    const day = 86_400_000;
    await NoticeModel.updateOne(
      { _id: fixedId(`notice ${key}`) },
      {
        $setOnInsert: {
          role: null,
          ...notice,
          author,
          department,
          section,
          expiresAt: new Date(Date.now() + daysLeft * day),
          createdAt: new Date(Date.now() - daysAgo * day),
          updatedAt: new Date(),
          isArchived: false,
        },
      },
      // The date of the notice is part of the demo, so the automatic one is off.
      { upsert: true, runValidators: true, timestamps: false },
    );
  }
  for (const { key, startsAt, endsAt, ...event } of data.events) {
    await EventModel.updateOne(
      { _id: fixedId(`event ${key}`) },
      { $setOnInsert: { ...event, startsAt: new Date(startsAt), endsAt: new Date(endsAt), isArchived: false } },
      { upsert: true, runValidators: true },
    );
  }
}

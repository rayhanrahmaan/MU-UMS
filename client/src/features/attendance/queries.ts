import { useQuery } from '@tanstack/react-query';
import type { AttendanceOverviewDto, CourseAttendance, SectionReportDto } from '@ums/shared';
import { api } from '@/lib/api';

/** Own sections for a teacher, all sections for an admin. */
export const useAttendanceOverview = () =>
  useQuery({
    queryKey: ['attendance', 'overview'],
    queryFn: () => api<AttendanceOverviewDto>('/attendance/overview'),
  });

export const useSectionReport = (section: string | undefined) =>
  useQuery({
    queryKey: ['attendance', 'report', section],
    queryFn: () => api<SectionReportDto>(`/attendance/sections/${section}/report`),
    enabled: Boolean(section),
  });

/** The courses of the signed-in student. */
export const useOwnAttendance = (isEnabled = true) =>
  useQuery({
    queryKey: ['attendance', 'mine'],
    queryFn: () => api<CourseAttendance[]>('/attendance/mine'),
    enabled: isEnabled,
  });

import { university } from '@/config/university.js';

/** Always visible, on every page. */
export function ProjectNotice() {
  return (
    <p role="note" className="project-notice bg-slate px-4 py-1.5 text-center text-xs font-semibold text-white">
      {university.projectNotice}
    </p>
  );
}

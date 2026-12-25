import { slotKey, university, WEEKDAYS } from '@ums/shared';
import { cx } from '@/lib/cx';
import { useActiveSemester } from '@/lib/semester';

/** A small week where each period can be switched on or off. */
export function SlotsEditor({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const semester = useActiveSemester();
  const { workingDays, periods } = semester.data ?? university;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] table-fixed border-separate border-spacing-1 text-center text-xs">
        <thead>
          <tr className="text-navy">
            <th scope="col" className="w-14 font-semibold">
              <span className="sr-only">Period</span>
            </th>
            {workingDays.map((day) => (
              <th key={day} scope="col" className="font-bold">
                {WEEKDAYS[day]!.slice(0, 3)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((period, index) => (
            <tr key={period.start}>
              <th scope="row" className="font-semibold tabular-nums">
                {period.start}
              </th>
              {workingDays.map((day) => {
                const key = slotKey(day, index);
                const isOff = value.includes(key);
                return (
                  <td key={key}>
                    <button
                      type="button"
                      aria-pressed={isOff}
                      aria-label={`${WEEKDAYS[day]} ${period.start}, not available`}
                      onClick={() => onChange(isOff ? value.filter((item) => item !== key) : [...value, key])}
                      className={cx(
                        'h-9 w-full rounded-lg border font-bold transition',
                        isOff
                          ? 'border-crimson bg-crimson text-white'
                          : 'border-soft bg-fill text-slate hover:border-royal hover:bg-white',
                      )}
                    >
                      {isOff ? 'Away' : 'Free'}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

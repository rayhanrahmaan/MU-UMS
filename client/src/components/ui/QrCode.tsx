import { memo } from 'react';
import { encode } from 'uqr';

/** One path for all dark squares. Neighbours in a row are joined, so no thin gaps appear between them. */
function toPath(rows: boolean[][]): string {
  let path = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (!row[x]) continue;
      const start = x;
      while (row[x + 1]) x += 1;
      path += `M${start} ${y}h${x - start + 1}v1H${start}z`;
    }
  });
  return path;
}

/** Always dark on white, because many phones cannot read an inverted code. */
export const QrCode = memo(function QrCode({ value, label }: { value: string; label: string }) {
  const { size, data } = encode(value, { ecc: 'M', border: 2 });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className="block w-full">
      <rect width={size} height={size} fill="white" />
      <path d={toPath(data)} fill="black" />
    </svg>
  );
});

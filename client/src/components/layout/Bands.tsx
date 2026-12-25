import { university } from '@/config/university.js';

/** Three small slanted blocks in the logo colours. Used in the sidebar. */
export function MiniBands() {
  return (
    <div aria-hidden className="flex gap-1 pl-1.5">
      <span className="h-2.5 w-16 -skew-x-[18deg] bg-white/35" />
      <span className="h-2.5 w-9 -skew-x-[18deg] bg-crimson" />
      <span className="h-2.5 w-5 -skew-x-[18deg] bg-white/15" />
    </div>
  );
}

/** Large slanted bands behind the login card. Hidden on small screens. */
export function HeroBands() {
  const photo = university.images.campus;
  return (
    <div aria-hidden className="absolute inset-0 hidden overflow-hidden lg:block">
      <div className="band inset-y-0 left-[46%] w-[80%] bg-navy" />
      <div className="band top-0 left-[27%] h-[58%] w-[17%] overflow-hidden bg-[#A9AEB9]">
        {photo && (
          <img src={photo} alt="" className="absolute inset-y-0 -left-1/2 h-full w-[200%] max-w-none skew-x-[18deg] object-cover" />
        )}
      </div>
      <div className="band bottom-0 left-[31%] h-[36%] w-[13.6%] bg-crimson" />
    </div>
  );
}

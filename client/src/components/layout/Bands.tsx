/** Large slanted bands behind the login card. Hidden on small screens. */
export function HeroBands() {
  return (
    <div aria-hidden className="absolute inset-0 hidden overflow-hidden lg:block">
      <div className="band inset-y-0 left-[46%] w-[80%] bg-navy" />
      <div className="band top-0 left-[27%] h-[58%] w-[17%] bg-[#A9AEB9]" />
      <div className="band bottom-0 left-[31%] h-[36%] w-[13.6%] bg-crimson" />
    </div>
  );
}

/** Two stripes of equal width near the right end of a dashboard banner. Navy shows after them. */
export function BannerBands() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="band -inset-y-2.5 right-[50px] w-[26px] bg-crimson md:right-[88px] md:w-11" />
      <div className="band -inset-y-2.5 right-3.5 w-[26px] bg-[#8A8F9E] md:right-[26px] md:w-11" />
    </div>
  );
}

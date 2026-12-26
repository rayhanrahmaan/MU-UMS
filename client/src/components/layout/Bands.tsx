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

/** The slanted stripes at the right end of a dashboard banner. */
export function BannerBands() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="band inset-y-0 -right-12 w-20 bg-crimson md:-right-10 md:w-36" />
      <div className="band inset-y-0 right-10 w-2.5 bg-[#A9AEB9] md:right-[118px] md:w-5" />
    </div>
  );
}

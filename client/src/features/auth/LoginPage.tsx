import { Navigate, useLocation } from 'react-router';
import { university } from '@ums/shared';
import { HeroBands } from '@/components/layout/Bands';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/Heading';
import { EmptyState } from '@/components/ui/States';
import { useAuth } from './AuthProvider';
import { LoginCard } from './LoginCard';

const links = [
  { href: '#glance', label: 'At a glance' },
  { href: '#announcements', label: 'Announcements' },
  { href: '#events', label: 'Events' },
];

const HeroText = () => (
  <>
    <p className="font-semibold text-white/80">{university.name}</p>
    <h1 className="mt-3 text-[32px] leading-[1.12] font-extrabold text-balance xl:text-[44px]">
      {university.systemName}
    </h1>
    <p className="mt-5 max-w-md text-white/85">{university.tagline}</p>
    <p className="mt-7 inline-block border-l-4 border-crimson pl-4 font-bold">{university.activeSemester.name}</p>
  </>
);

function Glance() {
  const [first, ...rest] = university.stats;
  return (
    <section aria-labelledby="glance" className="mx-auto max-w-[1200px] scroll-mt-6 px-4 py-14 md:px-8">
      <SectionHeading id="glance">University at a Glance</SectionHeading>
      <div className="mt-8 grid items-end gap-10 lg:grid-cols-[1fr_1.5fr]">
        <div>
          <p className="text-[56px] leading-none font-extrabold text-navy tabular-nums md:text-[76px]">{first!.value}</p>
          <p className="mt-3 text-lg font-semibold">{first!.label}</p>
        </div>
        <dl className="divide-y divide-line border-y border-line">
          {rest.map((stat) => (
            <div key={stat.label} className="flex items-baseline justify-between gap-6 py-4">
              <dt className="font-semibold">{stat.label}</dt>
              <dd className="text-2xl font-extrabold text-royal tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function LoginPage() {
  const { user } = useAuth();
  const { state } = useLocation();
  if (user) {
    const from = (state as { from?: string } | null)?.from;
    return <Navigate to={user.mustChangePassword ? '/change-password' : (from ?? '/app')} replace />;
  }

  return (
    <>
      <PublicHeader links={links} />
      <main>
        <div className="relative isolate overflow-hidden bg-[#E9ECF3]">
          <HeroBands />
          <div className="relative mx-auto grid max-w-[1200px] items-center px-4 py-10 md:px-8 lg:min-h-[660px] lg:grid-cols-[440px_1fr]">
            <div className="flex justify-center">
              <LoginCard />
            </div>
            <div className="hidden pl-[32%] text-white lg:block">
              <HeroText />
            </div>
          </div>
        </div>
        <div className="bg-navy px-4 py-10 text-white md:px-8 lg:hidden">
          <HeroText />
        </div>

        <Glance />

        <div className="border-t border-line bg-white">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 md:px-8 lg:grid-cols-[1.6fr_1fr]">
            <section aria-labelledby="announcements" className="scroll-mt-6">
              <SectionHeading id="announcements">Announcements</SectionHeading>
              <Card className="mt-6">
                <EmptyState title="No announcements yet">New announcements will appear here.</EmptyState>
              </Card>
            </section>
            <section aria-labelledby="events" className="scroll-mt-6">
              <SectionHeading id="events">Events</SectionHeading>
              <Card className="mt-6">
                <EmptyState title="No upcoming events">Dates for the semester will appear here.</EmptyState>
              </Card>
            </section>
          </div>
        </div>
      </main>
      <PublicFooter links={links} />
    </>
  );
}

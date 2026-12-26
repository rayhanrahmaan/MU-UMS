import { Navigate, useLocation } from 'react-router';
import { university } from '@ums/shared';
import { HeroBands } from '@/components/layout/Bands';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { useAuth } from './AuthProvider';
import { demoEvents, demoNotices } from './demoContent';
import { GlanceSection } from './GlanceSection';
import { focusLogin, LoginCard } from './LoginCard';
import { AnnouncementsSection, EventsSection } from './NewsSections';

const links = [
  { href: '#glance', label: 'At a glance' },
  { href: '#announcements', label: 'Announcements' },
  { href: '#events', label: 'Events' },
];
const footerLinks = [{ href: '#login-card', label: 'Sign in', onSelect: focusLogin }, ...links];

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

export function LoginPage() {
  const { user } = useAuth();
  const { state } = useLocation();
  const { from, notice } = (state ?? {}) as { from?: string; notice?: string };
  if (user) {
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
              <LoginCard notice={notice} />
            </div>
            <div className="hidden pl-[32%] text-white lg:block">
              <HeroText />
            </div>
          </div>
        </div>
        <div className="bg-navy px-4 py-10 text-white md:px-8 lg:hidden">
          <HeroText />
        </div>

        <GlanceSection />

        <div className="border-t border-line bg-white">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 md:px-8 lg:grid-cols-[1.6fr_1fr]">
            <AnnouncementsSection items={demoNotices} />
            <EventsSection items={demoEvents} />
          </div>
        </div>
      </main>
      <PublicFooter links={footerLinks} />
    </>
  );
}

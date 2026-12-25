import type { ReactNode } from 'react';
import { Globe, Mail, MapPin } from 'lucide-react';
import { university } from '@/config/university.js';
import { fullAddress, type PageLink } from './PublicHeader';

const { departments, email, images, name, tagline, website } = university;

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-[19px] font-bold text-crimson">{title}</h2>
      {children}
    </div>
  );
}

export function PublicFooter({ links = [] }: { links?: PageLink[] }) {
  return (
    <footer className="bg-navy text-sm text-white">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 sm:grid-cols-2 md:px-8 lg:grid-cols-[1.4fr_1.3fr_0.8fr_1.2fr]">
        <div>
          <img src={images.logoWhite} alt={name} width={1632} height={392} loading="lazy" className="h-12 w-auto" />
          <p className="mt-4 max-w-xs text-white/85">{tagline}</p>
        </div>
        <Column title="Departments">
          <ul className="space-y-2 text-white/85">
            {departments.map((item) => (
              <li key={item.short}>{item.name}</li>
            ))}
          </ul>
        </Column>
        <Column title="This page">
          <ul className="space-y-2">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="link-line text-white/85 transition hover:text-white">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </Column>
        <Column title="Contact">
          <ul className="space-y-3 text-white/85">
            <li className="flex gap-3">
              <MapPin size={18} className="shrink-0 text-crimson" aria-hidden /> {fullAddress}
            </li>
            <li className="flex gap-3">
              <Mail size={18} className="shrink-0 text-crimson" aria-hidden />
              <a href={`mailto:${email}`} className="link-line transition hover:text-white">
                {email}
              </a>
            </li>
            <li className="flex gap-3">
              <Globe size={18} className="shrink-0 text-crimson" aria-hidden />
              <a href={website} target="_blank" rel="noreferrer" className="link-line transition hover:text-white">
                University website
              </a>
            </li>
          </ul>
        </Column>
      </div>
    </footer>
  );
}

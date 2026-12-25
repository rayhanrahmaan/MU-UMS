import { Mail, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { university } from '@/config/university.js';

export interface PageLink {
  href: string;
  label: string;
  /** Replaces the normal jump to `href`. */
  onSelect?: () => void;
}

const { address, email, images, name } = university;
export const fullAddress = `${address.area}, ${address.city}, ${address.country}`;

export function PublicHeader({ links = [] }: { links?: PageLink[] }) {
  return (
    <header>
      <div className="bg-navy text-[13px] text-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 px-4 py-2 md:px-8">
          <a href={`mailto:${email}`} className="inline-flex items-center gap-2">
            <Mail size={14} aria-hidden /> <span className="link-line">{email}</span>
          </a>
          <span className="hidden items-center gap-2 sm:inline-flex">
            <MapPin size={14} aria-hidden /> {fullAddress}
          </span>
        </div>
      </div>
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-4 py-3 md:px-8">
          <Link to="/" aria-label={`${name} home`}>
            <img src={images.logo} alt={name} width={1632} height={392} className="h-11 w-auto md:h-13" />
          </Link>
          {links.length > 0 && (
            <nav aria-label="Page sections" className="hidden gap-7 font-semibold text-navy md:flex">
              {links.map((link) => (
                <a key={link.href} href={link.href} className="link-line">
                  {link.label}
                </a>
              ))}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}

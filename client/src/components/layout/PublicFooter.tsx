import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ArrowUp, Check, ChevronDown, Copy, ExternalLink, Globe, Mail, MapPin, type LucideIcon } from 'lucide-react';
import { university } from '@/config/university.js';
import { cx } from '@/lib/cx';
import { fullAddress, type PageLink } from './PublicHeader';

const { departments, email, images, name, projectNotice, tagline, website } = university;
const half = Math.ceil(departments.length / 2);
const departmentColumns = [departments.slice(0, half), departments.slice(half)];

interface SectionProps {
  title: string;
  /** Turns the section into an accordion on phones. */
  isCollapsible?: boolean;
  children: ReactNode;
}

function Section({ title, isCollapsible, children }: SectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();
  return (
    <div>
      <h2 className="text-[15px] leading-5 font-bold text-coral">
        {isCollapsible && (
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={contentId}
            onClick={() => setIsOpen((value) => !value)}
            className="flex min-h-11 w-full items-center justify-between text-left sm:hidden"
          >
            {title}
            <ChevronDown size={20} aria-hidden className={cx('transition', isOpen && 'rotate-180')} />
          </button>
        )}
        <span className={cx(isCollapsible && 'hidden sm:inline')}>{title}</span>
      </h2>
      <span aria-hidden className="mt-1.5 block h-0.5 w-6 bg-crimson" />
      <div
        id={contentId}
        className={cx(
          isCollapsible &&
            'grid transition-[grid-template-rows,visibility] duration-250 sm:visible sm:grid-rows-[1fr]',
          isCollapsible && (isOpen ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'),
        )}
      >
        {/* The side padding leaves room for the hover mark, which sits outside the text. */}
        <div className={cx(isCollapsible && '-mx-2 min-h-0 overflow-hidden px-2 sm:overflow-visible')}>
          <div className="pt-3.5">{children}</div>
        </div>
      </div>
    </div>
  );
}

interface FooterLinkProps {
  href: string;
  isExternal?: boolean;
  onClick?: (event: MouseEvent) => void;
  children: string;
}

/**
 * The icon shows on hover and focus, but its space is always kept. It stays on the same line
 * as the last word, so it can never wrap alone and add an empty line.
 */
function ExternalText({ children }: { children: string }) {
  const lastSpace = children.lastIndexOf(' ') + 1;
  return (
    <>
      {children.slice(0, lastSpace)}
      <span className="whitespace-nowrap">
        {children.slice(lastSpace)}
        <ExternalLink
          size={12}
          aria-hidden
          className="ml-1 inline-block align-[-1px] opacity-0 transition group-hover/link:opacity-100 group-focus-visible/link:opacity-100"
        />
      </span>
      <span className="sr-only"> (opens in a new tab)</span>
    </>
  );
}

/** The text moves with a transform and the mark is positioned outside it, so nothing else shifts. */
function FooterLink({ href, isExternal, onClick, children }: FooterLinkProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      {...(isExternal && { target: '_blank', rel: 'noreferrer' })}
      className="group/link relative flex items-center text-white/80 transition hover:text-white focus-visible:text-white max-sm:min-h-11"
    >
      <span
        aria-hidden
        className="absolute top-1 -left-1 h-3 w-1 -skew-x-[18deg] bg-crimson opacity-0 transition group-hover/link:opacity-100 group-focus-visible/link:opacity-100"
      />
      <span className="block transition motion-safe:group-hover/link:translate-x-1.5 motion-safe:group-focus-visible/link:translate-x-1.5">
        {isExternal ? <ExternalText>{children}</ExternalText> : children}
      </span>
    </a>
  );
}

const ContactIcon = ({ icon: Icon }: { icon: LucideIcon }) => (
  <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-white/10 text-coral transition group-hover/contact:bg-crimson group-hover/contact:text-white">
    <Icon size={16} aria-hidden />
  </span>
);

function CopyEmailButton() {
  const [result, setResult] = useState<'Copied' | 'Not copied' | null>(null);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    let next: 'Copied' | 'Not copied' = 'Copied';
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      next = 'Not copied';
    }
    setResult(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setResult(null), 2000);
  }

  const Icon = result === 'Copied' ? Check : Copy;
  return (
    <span className="relative shrink-0">
      <button
        type="button"
        onClick={() => void copy()}
        aria-label="Copy email address"
        className="grid size-8 place-items-center rounded-[10px] text-white/80 transition hover:bg-white/10 hover:text-white motion-safe:active:scale-95 max-sm:size-11"
      >
        <Icon key={result} size={16} aria-hidden className={cx(result && 'animate-pop')} />
      </button>
      {/* Placed above the button, so the row keeps its width. */}
      <span
        role="status"
        className={cx(
          'pointer-events-none absolute right-0 bottom-full mb-1 rounded-lg bg-white px-2 py-1 text-xs font-bold whitespace-nowrap text-navy',
          !result && 'sr-only',
        )}
      >
        {result}
      </span>
    </span>
  );
}

const contactLink =
  'flex items-center gap-2.5 transition hover:text-white focus-visible:text-white max-sm:min-h-11';

export function PublicFooter({ links }: { links: PageLink[] }) {
  return (
    <footer className="bg-navy text-sm leading-[19px] text-white/80">
      <div className="mx-auto max-w-[1200px] px-4 md:px-8">
        <div className="grid items-start gap-10 pt-10 pb-7 max-sm:gap-6 sm:grid-cols-2 lg:grid-cols-[1.2fr_2fr_0.8fr_minmax(max-content,1.3fr)]">
          <div>
            <img src={images.logoWhite} alt={name} width={1632} height={392} loading="lazy" className="h-auto w-[170px]" />
            <p className="mt-3 max-w-[230px]">{tagline}</p>
          </div>

          <Section title="Departments" isCollapsible>
            <div className="grid gap-x-6 sm:grid-cols-2">
              {departmentColumns.map((column, index) => (
                <ul key={index} className="sm:space-y-2">
                  {column.map((item) => (
                    <li key={item.short}>
                      <FooterLink href={item.url} isExternal>
                        {item.name}
                      </FooterLink>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </Section>

          <Section title="Quick links" isCollapsible>
            <ul className="sm:space-y-2">
              {links.map(({ href, label, onSelect }) => (
                <li key={href}>
                  <FooterLink
                    href={href}
                    onClick={
                      onSelect &&
                      ((event) => {
                        event.preventDefault();
                        onSelect();
                      })
                    }
                  >
                    {label}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Contact">
            <ul className="space-y-2.5">
              <li className="group/contact flex items-center gap-2.5">
                <ContactIcon icon={MapPin} />
                <span className="max-w-[180px]">{fullAddress}</span>
              </li>
              <li className="group/contact flex items-center gap-1">
                <a href={`mailto:${email}`} className={contactLink}>
                  <ContactIcon icon={Mail} />
                  <span className="whitespace-nowrap">{email}</span>
                </a>
                <CopyEmailButton />
              </li>
              <li className="group/contact">
                <a href={website} target="_blank" rel="noreferrer" className={contactLink}>
                  <ContactIcon icon={Globe} />
                  <span>
                    University website
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                </a>
              </li>
            </ul>
          </Section>
        </div>

        <div className="flex flex-col items-start gap-3 border-t border-white/15 text-[13px] max-sm:py-4 sm:min-h-13 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl">{projectNotice}</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0 })}
            className="group/top inline-flex h-9 shrink-0 items-center gap-2 rounded-control border border-white/25 px-4 font-bold text-white transition hover:border-white/60 hover:bg-white/10 motion-safe:active:scale-97 max-sm:h-11"
          >
            Back to top
            <ArrowUp size={16} aria-hidden className="transition motion-safe:group-hover/top:-translate-y-1" />
          </button>
        </div>
      </div>
    </footer>
  );
}

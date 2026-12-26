import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Ban, Link2, RefreshCw, SearchX, ShieldAlert, ShieldCheck, type LucideIcon } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import type { VerificationDto } from '@ums/shared';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { MainButton } from '@/components/ui/MainButton';
import { ErrorState, LoadingRows } from '@/components/ui/States';
import { university } from '@/config/university.js';
import { api, ApiError } from '@/lib/api';
import { cx } from '@/lib/cx';
import { formatMoment } from '@/lib/format';
import { FileCheck } from './FileCheck';
import { TranscriptRecord } from './TranscriptRecord';

type Outcome = VerificationDto['status'] | 'missing';

/** Each answer has its own colour, icon and first words, so nobody mixes them up. */
const outcomes: Record<Outcome, { icon: LucideIcon; panel: string; title: string; text: string }> = {
  valid: {
    icon: ShieldCheck,
    panel: 'bg-positive text-white',
    title: 'Valid transcript',
    text: 'The university issued this transcript and it is still current. Compare the paper with the results below.',
  },
  superseded: {
    icon: RefreshCw,
    panel: 'bg-[#fff1d6] text-[#6b4000] ring-2 ring-[#e0a33a] ring-inset',
    title: 'Superseded, no longer current',
    text: 'This transcript was real when it was issued, but it is out of date now. Ask the student for the newest one.',
  },
  revoked: {
    icon: Ban,
    panel: 'bg-crimson-dark text-white',
    title: 'Revoked, do not accept',
    text: 'The university took this transcript back. It has no value, even if the paper looks right.',
  },
  broken: {
    icon: ShieldAlert,
    panel: 'bg-navy text-white',
    title: 'Cannot be confirmed',
    text: 'The stored record does not match its seal. Contact the university before you accept this transcript.',
  },
  missing: {
    icon: SearchX,
    panel: 'bg-white text-navy ring-2 ring-soft ring-inset',
    title: 'Not found',
    text: 'The university has no transcript with this code. Check the link for a typing mistake. If the link is right, the paper is not genuine.',
  },
};

function OutcomePanel({ outcome, data }: { outcome: Outcome; data?: VerificationDto }) {
  const { icon: Icon, panel, title, text } = outcomes[outcome];
  const facts: [string, string][] = data
    ? [
        ['Serial number', data.serial],
        ['Student', `${data.studentName}, ${data.studentId}`],
        ['Issued', formatMoment(data.issuedAt)],
        ...(data.endedAt
          ? [[outcome === 'revoked' ? 'Revoked' : 'Superseded', formatMoment(data.endedAt)] as [string, string]]
          : []),
      ]
    : [];
  return (
    <section role="status" className={cx('rounded-card p-6 md:p-8', panel)}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Icon size={64} strokeWidth={1.8} className="shrink-0" aria-hidden />
        <div className="min-w-0">
          <h2 className="text-[27px] leading-tight font-extrabold md:text-[32px]">{title}</h2>
          <p className="mt-1.5 max-w-2xl font-semibold">{text}</p>
        </div>
      </div>
      {facts.length > 0 && (
        <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 border-t border-current/25 pt-5">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[13px] font-semibold">{label}</dt>
              <dd className="font-extrabold break-words tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** Finds the code in a full link, or accepts the code alone. */
const findCode = (text: string) => /(?:^|\/verify\/)([\w-]{22})\/?$/.exec(text.trim())?.[1] ?? null;

function CodeForm() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const code = findCode(text);
    if (!code) {
      setError('Copy the whole link from the bottom of the transcript');
      return;
    }
    void navigate(`/verify/${code}`);
  }

  return (
    <Card labelledBy="code-title">
      <CardTitle id="code-title">Check a transcript</CardTitle>
      <p className="mt-3">Scan the QR code on the paper, or type the link from the bottom of the page.</p>
      <form onSubmit={handleSubmit} noValidate className="mt-5 max-w-xl">
        <Field label="Link on the transcript" icon={Link2} error={error}>
          {(control) => (
            <input
              {...control}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setError(undefined);
              }}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={300}
            />
          )}
        </Field>
        <MainButton className="mt-2">Check transcript</MainButton>
      </form>
    </Card>
  );
}

function Verification({ token }: { token: string }) {
  const query = useQuery({
    queryKey: ['verify', token],
    queryFn: () => api<VerificationDto>(`/verify/${encodeURIComponent(token)}`),
    staleTime: 0,
  });
  if (query.isPending) return <LoadingRows />;
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404) {
      return (
        <>
          <OutcomePanel outcome="missing" />
          <CodeForm />
        </>
      );
    }
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  const { status, record, pdfHash } = query.data;
  return (
    <>
      <OutcomePanel outcome={status} data={query.data} />
      {record && (
        <Card labelledBy="record-title">
          <CardTitle id="record-title">Official results</CardTitle>
          <p className="mt-3 mb-6">
            {status === 'valid'
              ? 'Every line on the paper must match this list.'
              : 'These are the results as they were on the day of issue. They are not current.'}
          </p>
          <TranscriptRecord snapshot={record} />
        </Card>
      )}
      {pdfHash && (
        <Card labelledBy="file-title">
          <CardTitle id="file-title">Check a PDF file</CardTitle>
          <div className="mt-4">
            <FileCheck pdfHash={pdfHash} />
          </div>
        </Card>
      )}
    </>
  );
}

const footerLinks = [
  { href: '/', label: 'Sign in' },
  { href: '/verify', label: 'Check a transcript' },
];

/** Public page behind the QR code of a transcript. It works without a login. */
export function VerifyPage() {
  const { token } = useParams();
  return (
    <>
      <PublicHeader />
      <main className="app-shell min-h-[60vh]">
        <div className="mx-auto max-w-[860px] px-4 py-8 md:px-8">
          <PageHeader title="Transcript check" description={university.name} />
          <div className="space-y-[22px]">{token ? <Verification key={token} token={token} /> : <CodeForm />}</div>
        </div>
      </main>
      <PublicFooter links={footerLinks} />
    </>
  );
}

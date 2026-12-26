import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, ExternalLink, TriangleAlert } from 'lucide-react';
import { useParams } from 'react-router';
import type { TranscriptDto, TranscriptPreviewDto } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { DownloadButton } from '@/components/ui/DownloadButton';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { formatMoment } from '@/lib/format';
import { addressWarning, IssueDialog, RevokeDialog } from './TranscriptDialogs';
import { TranscriptRecord } from './TranscriptRecord';
import { transcriptLabels } from './transcriptView';

function IssuedItem({ item, onRevoke }: { item: TranscriptDto; onRevoke: () => void }) {
  const { label, tone } = transcriptLabels[item.status];
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <p className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-extrabold text-navy tabular-nums">{item.serial}</span>
        <Badge tone={tone}>{label}</Badge>
      </p>
      <p className="mt-1 text-[13px] tabular-nums">
        Issued {formatMoment(item.issuedAt)} by {item.issuedBy}
      </p>
      {item.endedAt && (
        <p className="mt-1 text-[13px] tabular-nums">
          {label} {formatMoment(item.endedAt)}
          {item.revokeReason && `. Reason: ${item.revokeReason}`}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <DownloadButton path={`/transcripts/${item.id}/pdf`} fileName={`${item.serial}.pdf`} label="PDF" size="sm" about={item.serial} />
        <a
          href={item.verifyPath}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-2 rounded-control bg-sky px-3 text-[13px] font-semibold text-royal-dark transition hover:bg-royal hover:text-white"
        >
          <ExternalLink size={16} aria-hidden /> Public page
          <span className="sr-only"> of {item.serial}, opens in a new tab</span>
        </a>
        {item.status !== 'revoked' && (
          <Button variant="danger" size="sm" onClick={onRevoke}>
            <Ban size={16} aria-hidden /> Revoke
          </Button>
        )}
      </div>
    </li>
  );
}

export function StudentTranscriptPage() {
  const { student = '' } = useParams();
  const client = useQueryClient();
  const showToast = useToast();
  const [isIssuing, setIsIssuing] = useState(false);
  const [revoking, setRevoking] = useState<TranscriptDto | null>(null);
  const key = ['transcripts', 'preview', student];
  const query = useQuery({
    queryKey: key,
    queryFn: () => api<TranscriptPreviewDto>(`/transcripts/students/${student}/preview`),
    staleTime: 0,
  });

  if (query.isPending) return <LoadingRows />;
  if (!query.data) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const preview = query.data;
  const warning = addressWarning(preview.address);

  function handleDone(updated: TranscriptPreviewDto, message: string) {
    client.setQueryData(key, updated);
    void client.invalidateQueries({ queryKey: ['transcripts'], predicate: ({ queryKey }) => queryKey[1] !== 'preview' });
    showToast(message);
  }

  return (
    <>
      <PageHeader
        title={preview.student.name}
        description={`Transcripts of ${preview.student.studentId}`}
        actions={<SoftLink to="/app/transcripts">All transcripts</SoftLink>}
      />
      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Card labelledBy="preview-title">
          <CardTitle id="preview-title" action={<Badge tone="info">Not issued yet</Badge>}>
            Preview from published results
          </CardTitle>
          <div className="mt-6">
            {preview.snapshot ? (
              <TranscriptRecord snapshot={preview.snapshot} />
            ) : (
              <EmptyState title="This student has no published results yet">
                A transcript can be issued after the first published result.
              </EmptyState>
            )}
          </div>
        </Card>
        <div className="space-y-[22px]">
          {preview.snapshot && (
            <Card labelledBy="issue-title">
              <CardTitle id="issue-title">Issue a transcript</CardTitle>
              <p className="mt-4">An A4 PDF with a serial number and a QR code. Its content never changes after this.</p>
              {warning && (
                <p className="mt-4 flex items-start gap-2.5 text-sm font-semibold text-caution">
                  <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
                  <span className="min-w-0 break-words">{warning}</span>
                </p>
              )}
              <Button className="mt-5" onClick={() => setIsIssuing(true)}>
                Issue transcript
              </Button>
            </Card>
          )}
          <Card labelledBy="history-title">
            <CardTitle id="history-title">Issued before</CardTitle>
            <div className="mt-5">
              {preview.transcripts.length === 0 ? (
                <p>No transcript was issued for this student.</p>
              ) : (
                <ul className="divide-y divide-[#edf0f7]">
                  {preview.transcripts.map((item) => (
                    <IssuedItem key={item.id} item={item} onRevoke={() => setRevoking(item)} />
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>
      {isIssuing && <IssueDialog preview={preview} onDone={handleDone} onClose={() => setIsIssuing(false)} />}
      {revoking && <RevokeDialog transcript={revoking} onDone={handleDone} onClose={() => setRevoking(null)} />}
    </>
  );
}

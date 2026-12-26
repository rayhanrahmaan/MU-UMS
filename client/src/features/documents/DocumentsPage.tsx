import { ExternalLink } from 'lucide-react';
import type { OwnTranscriptDto } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DownloadButton } from '@/components/ui/DownloadButton';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { transcriptLabels } from '@/features/transcripts/transcriptView';
import { formatMoment } from '@/lib/format';
import { AdmitCard } from './AdmitCard';
import { useOwnTranscripts } from './queries';

function TranscriptList({ items }: { items: OwnTranscriptDto[] }) {
  if (items.length === 0) {
    return <EmptyState title="You have no transcript yet">Ask the registrar to issue one.</EmptyState>;
  }
  const [newest] = items;
  return (
    <>
      <RowList>
        {items.map((item) => (
          <Row
            key={item.id}
            title={
              <span className="flex flex-wrap items-center gap-2 tabular-nums">
                {item.serial}
                <Badge tone={transcriptLabels[item.status].tone}>{transcriptLabels[item.status].label}</Badge>
              </span>
            }
            detail={
              <span className="tabular-nums">
                Issued {formatMoment(item.issuedAt)}
                {item.endedAt && `. ${transcriptLabels[item.status].label} ${formatMoment(item.endedAt)}`}
              </span>
            }
            end={
              item.status === 'valid' && (
                <span className="flex flex-wrap items-center gap-2">
                  <a
                    href={item.verifyPath}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 px-2 text-sm font-bold text-royal"
                  >
                    <span className="link-line">Public page</span>
                    <ExternalLink size={16} aria-hidden />
                    <span className="sr-only">, opens in a new tab</span>
                  </a>
                  <DownloadButton
                    path={`/transcripts/${item.id}/pdf`}
                    fileName={`${item.serial}.pdf`}
                    label="Download PDF"
                    about={item.serial}
                  />
                </span>
              )
            }
          />
        ))}
      </RowList>
      {newest!.status !== 'valid' && (
        <p className="mt-4 font-semibold text-caution">
          You have no valid transcript now. Ask the registrar for a new one.
        </p>
      )}
    </>
  );
}

function TranscriptCard() {
  const query = useOwnTranscripts();
  return (
    <Card labelledBy="transcript-title">
      <CardTitle id="transcript-title">Transcript</CardTitle>
      <div className="mt-3">
        {query.isPending ? (
          <LoadingRows rows={2} />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <TranscriptList items={query.data} />
        )}
      </div>
    </Card>
  );
}

export function DocumentsPage() {
  return (
    <>
      <PageHeader title="Documents" description="Your official papers as PDF files." />
      <div className="space-y-[22px]">
        <AdmitCard />
        <TranscriptCard />
      </div>
    </>
  );
}

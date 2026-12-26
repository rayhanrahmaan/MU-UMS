import { IdCard, ScrollText } from 'lucide-react';
import { SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { Row, RowList } from '@/components/ui/Row';
import { admitCardStates } from '@/features/documents/AdmitCard';
import { useAdmitCard, useOwnTranscripts } from '@/features/documents/queries';

/** One row per document with its state. The files are on the documents page. */
export function DocumentsCard() {
  const admitCard = useAdmitCard();
  const transcripts = useOwnTranscripts();
  const valid = transcripts.data?.find((item) => item.status === 'valid');
  const waiting = (query: { isError: boolean }) => (query.isError ? 'Not available now' : 'Loading');
  return (
    <Card labelledBy="documents-title">
      <CardTitle id="documents-title">Documents</CardTitle>
      <div className="mt-3">
        <RowList>
          <Row
            icon={IdCard}
            iconTone={admitCard.data?.state === 'dues' ? 'caution' : 'info'}
            title="Admit card"
            detail={admitCard.data ? admitCardStates[admitCard.data.state].short : waiting(admitCard)}
            end={
              <SoftLink to="/app/documents" about="Admit card">
                Open
              </SoftLink>
            }
          />
          <Row
            icon={ScrollText}
            title="Transcript"
            detail={transcripts.data ? (valid ? `Ready, ${valid.serial}` : 'No valid transcript') : waiting(transcripts)}
            end={
              <SoftLink to="/app/documents" about="Transcript">
                Open
              </SoftLink>
            }
          />
        </RowList>
      </div>
    </Card>
  );
}

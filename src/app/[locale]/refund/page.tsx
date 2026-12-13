import { LegalPage, legalMetadata, type LegalPageProps } from '../_server/LegalPage';

export function generateMetadata({ params }: LegalPageProps) {
  return legalMetadata('refund', params);
}

export default function Page({ params }: LegalPageProps) {
  return <LegalPage kind="refund" params={params} />;
}

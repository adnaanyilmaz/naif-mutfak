import { LegalPage, legalMetadata, type LegalPageProps } from '../_server/LegalPage';

export function generateMetadata({ params }: LegalPageProps) {
  return legalMetadata('terms', params);
}

export default function Page({ params }: LegalPageProps) {
  return <LegalPage kind="terms" params={params} />;
}

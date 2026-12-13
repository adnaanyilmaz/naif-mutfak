import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

const link = 'inline-flex min-h-11 min-w-11 items-center underline underline-offset-4 hover:text-terracotta-deep';

export function LegalLinks({ showEbooks }: { showEbooks: boolean }) {
  const t = useTranslations('Legal');
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-[0.8125rem] text-stone">
      <Link href="/privacy" className={link}>{t('privacyLink')}</Link>
      {showEbooks && (
        <>
          <Link href="/terms" className={link}>{t('termsLink')}</Link>
          <Link href="/refund" className={link}>{t('refundLink')}</Link>
        </>
      )}
    </div>
  );
}

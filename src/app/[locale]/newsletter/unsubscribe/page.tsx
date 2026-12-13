import { NewsletterPage, type NewsletterProps } from '../NewsletterPage';

export default function Page(props: NewsletterProps) {
  return <NewsletterPage {...props} action="unsubscribe" />;
}

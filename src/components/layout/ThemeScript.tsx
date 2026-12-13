// Synchronous, static head script. Only the public layout includes this.
const script = `try {
  const theme = localStorage.getItem('nm:theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch {}`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}

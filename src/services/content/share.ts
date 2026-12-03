export interface ShareInput {
  url: string;
  title: string;
  imageUrl: string | null;
}

/** Plain share links: no third-party scripts or trackers. */
export function buildShareLinks({ url, title, imageUrl }: ShareInput): { whatsapp: string; pinterest: string } {
  const e = encodeURIComponent;
  const media = imageUrl ? `&media=${e(imageUrl)}` : '';
  return {
    whatsapp: `https://wa.me/?text=${e(`${title} ${url}`)}`,
    pinterest: `https://pinterest.com/pin/create/button/?url=${e(url)}${media}&description=${e(title)}`,
  };
}

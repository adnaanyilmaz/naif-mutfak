/** Average silent-reading speed used for the article header estimate (DESIGN.md › Blog Article Layout). */
export const WORDS_PER_MINUTE = 200;

/** Strips Markdown syntax that is not read aloud: directives, code fences, image/link targets, HTML tags. */
function readableText(markdown: string): string {
  return markdown
    .replace(/^:{2,3}\w+(\{[^}]*\})?\s*$/gm, ' ') // ::ebook{…} directives
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links keep their text
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`~|-]+/g, ' ');
}

export function countWords(markdown: string): number {
  // Unicode letters/digits so Turkish (ç, ğ, ı, İ, ö, ş, ü) and Arabic words count as one word each.
  return readableText(markdown).match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu)?.length ?? 0;
}

/** Whole minutes, rounded up, never below 1. */
export function readingMinutes(markdown: string, wordsPerMinute: number = WORDS_PER_MINUTE): number {
  return Math.max(1, Math.ceil(countWords(markdown) / wordsPerMinute));
}

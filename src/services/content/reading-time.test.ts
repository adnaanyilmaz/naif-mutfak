import { describe, expect, it } from 'vitest';
import { countWords, readingMinutes } from './reading-time';

describe('countWords', () => {
  it('counts Turkish words with special letters as single words', () => {
    expect(countWords('Çılgın şöför İğne ığdır günü')).toBe(5);
  });

  it('ignores markdown syntax, image targets and directives but keeps link text', () => {
    const md = '## Başlık\n\n![kapak](https://x.test/a.jpg)\n\n[Tarife geç](#recipe) **kalın** yazı\n\n::ebook{product="x"}\n';
    expect(countWords(md)).toBe(5);
  });

  it('counts Arabic words', () => {
    expect(countWords('كتب طبخ رقمية من مطبخنا')).toBe(5);
  });
});

describe('readingMinutes', () => {
  it('never returns less than one minute', () => {
    expect(readingMinutes('')).toBe(1);
  });

  it('rounds up at 200 words per minute', () => {
    expect(readingMinutes(Array.from({ length: 201 }, () => 'kelime').join(' '))).toBe(2);
    expect(readingMinutes(Array.from({ length: 400 }, () => 'kelime').join(' '))).toBe(2);
  });
});

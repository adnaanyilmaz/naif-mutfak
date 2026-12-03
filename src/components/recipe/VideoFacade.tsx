'use client';

import { useEffect, useRef, useState } from 'react';
import { youTubeEmbedUrl, youTubeThumbnailUrl } from '@/services/media/youtube';

interface VideoFacadeProps {
  youtubeId: string;
  /** Accessible name of the player, e.g. "Lor peyniri videosu". */
  title: string;
  /** Accessible name of the play button, e.g. "Lor peyniri videosunu oynat". */
  playLabel: string;
}

/**
 * Click-to-play YouTube player (DESIGN.md › Video Recipe Block). Nothing from YouTube's player loads, and nothing
 * plays, until the visitor presses play: no autoplay on load or scroll, muted or not. After the click the
 * privacy-enhanced iframe replaces the poster and receives focus.
 */
export function VideoFacade({ youtubeId, title, playLabel }: VideoFacadeProps) {
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (playing) frameRef.current?.focus();
  }, [playing]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
      {playing ? (
        <iframe
          ref={frameRef}
          src={youTubeEmbedUrl(youtubeId)}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={playLabel} className="group absolute inset-0 size-full">
          {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube poster, fixed size. */}
          <img
            src={youTubeThumbnailUrl(youtubeId)}
            alt=""
            width={480}
            height={360}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
          <span
            aria-hidden
            className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-pill bg-terracotta text-2xl text-on-accent shadow-lift transition-transform duration-200 ease-editorial motion-safe:group-hover:scale-[1.06]"
          >
            <span className="ms-1">▶</span>
          </span>
        </button>
      )}
    </div>
  );
}

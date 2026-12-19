export type VideoEmbedKind = 'youtube' | 'vimeo' | 'direct' | 'data' | 'none';

export interface ParsedVideoSource {
  kind: VideoEmbedKind;
  src: string;
}

export function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const withProtocol =
      /^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')
        ? trimmed
        : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidGitHubRepoUrl(raw?: string): boolean {
  const safe = sanitizeExternalUrl(raw);
  if (!safe) return false;
  try {
    const url = new URL(safe);
    const host = url.hostname.toLowerCase();
    return host === 'github.com' || host === 'www.github.com';
  } catch {
    return false;
  }
}

export function formatGitHubRepoLabel(raw?: string): string | null {
  const safe = sanitizeExternalUrl(raw);
  if (!safe) return null;
  try {
    const url = new URL(safe);
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}/${parts[1]}`;
    }
    return `${url.hostname}${url.pathname}`;
  } catch {
    return null;
  }
}

export function parseDemoVideoSource(raw?: string): ParsedVideoSource {
  if (!raw || typeof raw !== 'string') {
    return { kind: 'none', src: '' };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { kind: 'none', src: '' };

  if (/^data:video\/(mp4|webm|ogg);base64,/i.test(trimmed)) {
    return { kind: 'data', src: trimmed };
  }

  const safe = sanitizeExternalUrl(trimmed);
  if (!safe) return { kind: 'none', src: '' };

  try {
    const url = new URL(safe);
    const host = url.hostname.toLowerCase();

    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtu.be'
    ) {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = url.pathname.split('/').filter(Boolean)[0] ?? '';
      } else if (url.pathname.startsWith('/embed/')) {
        videoId = url.pathname.split('/')[2] ?? '';
      } else if (url.pathname.startsWith('/shorts/')) {
        videoId = url.pathname.split('/')[2] ?? '';
      } else {
        videoId = url.searchParams.get('v') ?? '';
      }
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          kind: 'youtube',
          src: `https://www.youtube-nocookie.com/embed/${videoId}`,
        };
      }
    }

    if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
      const match = url.pathname.match(/\/(?:video\/)?(\d{5,15})/);
      if (match?.[1]) {
        return {
          kind: 'vimeo',
          src: `https://player.vimeo.com/video/${match[1]}`,
        };
      }
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url.pathname + url.search)) {
      return { kind: 'direct', src: safe };
    }

    return { kind: 'none', src: '' };
  } catch {
    return { kind: 'none', src: '' };
  }
}

export function isCampusEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.(edu|ac\.in|edu\.in|ac\.uk)$/i.test(trimmed);
}

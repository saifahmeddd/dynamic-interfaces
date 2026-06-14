'use client';

// Deterministic color palette for avatars
const AVATAR_COLORS = [
  '#374151', '#1e3a5f', '#312e81', '#4a1942',
  '#1a3a2a', '#3b1f00', '#1f2d3d', '#2d1515',
];

function getColorIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % AVATAR_COLORS.length;
}

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const SIZE_MAP = {
  xs: { px: 20, fontSize: 9 },
  sm: { px: 24, fontSize: 11 },
  md: { px: 32, fontSize: 13 },
};

interface UserAvatarProps {
  name?: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md';
  userId?: string;
}

export function UserAvatar({ name, avatarUrl, size = 'sm', userId }: UserAvatarProps) {
  const { px, fontSize } = SIZE_MAP[size];
  const seed = userId ?? name ?? 'user';
  const bg = AVATAR_COLORS[getColorIndex(seed)];

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: px,
        height: px,
        borderRadius: '50%',
        backgroundColor: bg,
        flexShrink: 0,
        overflow: 'hidden',
        fontSize,
        fontWeight: 500,
        color: 'var(--textprimary)',
        userSelect: 'none',
      }}
      title={name}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name ?? 'User'}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}

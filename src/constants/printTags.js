// プリント用プリセットタグ

export const PRINT_TAGS = [
    { id: 'math', label: 'さんすう', emoji: '🔢', color: '#3b82f6' },
    { id: 'japanese', label: 'こくご', emoji: '📖', color: '#ef4444' },
    { id: 'english', label: 'えいご', emoji: '🔤', color: '#8b5cf6' },
    { id: 'science', label: 'りか', emoji: '🔬', color: '#22c55e' },
    { id: 'social', label: 'しゃかい', emoji: '🌍', color: '#f59e0b' },
    { id: 'art', label: 'ずこう', emoji: '🎨', color: '#ec4899' },
    { id: 'music', label: 'おんがく', emoji: '🎵', color: '#14b8a6' },
    { id: 'pe', label: 'たいいく', emoji: '⚽', color: '#f97316' },
    { id: 'homework', label: 'しゅくだい', emoji: '📝', color: '#6366f1' },
    { id: 'test', label: 'テスト', emoji: '✏️', color: '#dc2626' },
    { id: 'research', label: 'じゆうけんきゅう', emoji: '🔎', color: '#0ea5e9' },
];

export const PRINT_TAG_MAP = Object.fromEntries(
    PRINT_TAGS.map((tag) => [tag.id, tag])
);

export const CATEGORIES = {
    CAN_DO: {
        id: 'can_do',
        label: 'できた！',
        emoji: '✅',
        color: '#16a34a',
        bgColor: '#f0fdf4',
        borderColor: '#86efac',
        description: '新しくできるようになったこと',
    },
    LIKES: {
        id: 'likes',
        label: '好き',
        emoji: '❤️',
        color: '#e11d48',
        bgColor: '#fef2f2',
        borderColor: '#fda4af',
        description: '興味を示したもの、喜んだこと',
    },
    DISLIKES: {
        id: 'dislikes',
        label: '嫌い・苦手',
        emoji: '👎',
        color: '#a855f7',
        bgColor: '#fdf4ff',
        borderColor: '#ebb4f5',
        description: '避けたもの、嫌がったこと',
    },
    CHALLENGING: {
        id: 'challenging',
        label: 'できない',
        emoji: '❌',
        color: '#0891b2',
        bgColor: '#f0f9f9',
        borderColor: '#8cd2d7',
        description: 'できないこと',
    },
};

export const CATEGORY_LIST = Object.values(CATEGORIES);

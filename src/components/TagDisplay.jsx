import { CATEGORIES } from '../constants/categories';
import styles from '../styles/TagDisplay.module.css';

export default function TagDisplay({ analysis }) {
    if (!analysis) return null;

    const categoryMap = [
        { key: 'can_do', category: CATEGORIES.CAN_DO },
        { key: 'likes', category: CATEGORIES.LIKES },
        { key: 'dislikes', category: CATEGORIES.DISLIKES },
        { key: 'challenging', category: CATEGORIES.CHALLENGING },
    ];

    const hasAnyTags = categoryMap.some(
        ({ key }) => analysis[key] && analysis[key].length > 0
    );

    if (!hasAnyTags) {
        return (
            <div className={styles.empty}>
                タグが見つかりませんでした
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {categoryMap.map(({ key, category }) => {
                const items = analysis[key] || [];
                if (items.length === 0) return null;

                return (
                    <div
                        key={key}
                        className={styles.categoryCard}
                        style={{
                            backgroundColor: category.bgColor,
                            borderColor: category.borderColor,
                        }}
                    >
                        <div className={styles.categoryHeader}>
                            <span className={styles.emoji}>{category.emoji}</span>
                            <span
                                className={styles.categoryLabel}
                                style={{ color: category.color }}
                            >
                                {category.label}
                            </span>
                            <span className={styles.count}>{items.length}件</span>
                        </div>
                        <ul className={styles.tagList}>
                            {items.map((item, index) => (
                                <li key={index} className={styles.tagItem}>
                                    <span
                                        className={styles.tag}
                                        style={{
                                            backgroundColor: category.color + '20',
                                            color: category.color,
                                            borderColor: category.borderColor,
                                        }}
                                    >
                                        {typeof item === 'string' ? item : item.tag}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                );
            })}
        </div>
    );
}

import { useState } from 'react';
import TagDisplay from './TagDisplay';
import { CATEGORY_LIST } from '../constants/categories';
import styles from '../styles/RecordList.module.css';

export default function RecordList({ records, isLoading }) {
    const [filterCategory, setFilterCategory] = useState('all');
    const [filterChildId, setFilterChildId] = useState('all');

    // 児童IDの一覧を抽出
    const childIds = [...new Set(records.filter((r) => r.childId).map((r) => r.childId))];
    const childNames = {};
    records.forEach((r) => {
        if (r.childId && r.childName) childNames[r.childId] = r.childName;
    });

    // フィルタリング
    const filteredRecords = records.filter((record) => {
        if (filterChildId !== 'all' && record.childId !== filterChildId) return false;
        if (filterCategory !== 'all') {
            const items = record.analysis?.[filterCategory] || [];
            if (items.length === 0) return false;
        }
        return true;
    });

    const formatDate = (date) => {
        if (!date) return '';
        const d = date instanceof Date ? date : new Date(date);
        return d.toLocaleDateString('ja-JP', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    if (isLoading) {
        return (
            <div className={styles.loading}>
                <div className={styles.spinner} />
                <p>記録を読み込み中...</p>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <h2 className={styles.title}>📋 記録一覧</h2>

            {/* フィルター */}
            <div className={styles.filters}>
                <div className={styles.filterGroup}>
                    <label className={styles.filterLabel}>カテゴリー</label>
                    <select
                        className={styles.filterSelect}
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                    >
                        <option value="all">すべて</option>
                        {CATEGORY_LIST.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.emoji} {cat.label}
                            </option>
                        ))}
                    </select>
                </div>

                {childIds.length > 0 && (
                    <div className={styles.filterGroup}>
                        <label className={styles.filterLabel}>子ども</label>
                        <select
                            className={styles.filterSelect}
                            value={filterChildId}
                            onChange={(e) => setFilterChildId(e.target.value)}
                        >
                            <option value="all">全員</option>
                            {childIds.map((id) => (
                                <option key={id} value={id}>
                                    {childNames[id] || id}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div className={styles.recordCount}>
                    {filteredRecords.length}件の記録
                </div>
            </div>

            {/* 記録リスト */}
            {filteredRecords.length === 0 ? (
                <div className={styles.empty}>
                    <p>記録がありません</p>
                    <p className={styles.emptyHint}>上のフォームから記録を追加してください</p>
                </div>
            ) : (
                <div className={styles.list}>
                    {filteredRecords.map((record) => (
                        <div key={record.id} className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div className={styles.cardMeta}>
                                    <span className={styles.date}>
                                        📅 {formatDate(record.createdAt)}
                                    </span>
                                    {record.childName && (
                                        <span className={styles.childBadge}>
                                            👦 {record.childName}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <p className={styles.recordText}>{record.text}</p>

                            {record.analysis && (
                                <div className={styles.analysisSection}>
                                    <TagDisplay analysis={record.analysis} />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

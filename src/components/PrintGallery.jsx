import { useState } from 'react';
import { PRINT_TAGS, PRINT_TAG_MAP } from '../constants/printTags';
import { deletePrint } from '../services/printsService';
import styles from '../styles/PrintGallery.module.css';

export default function PrintGallery({ prints, isLoading, isDemoMode, onPrintDeleted }) {
    const [filterTag, setFilterTag] = useState('all');
    const [selectedPrint, setSelectedPrint] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // フィルタリング
    const filteredPrints = prints.filter((p) => {
        if (filterTag === 'all') return true;
        const allTags = [...(p.tags || []), ...(p.customTags || [])];
        return allTags.includes(filterTag);
    });

    // 使用されているタグの集計
    const usedTags = new Set();
    prints.forEach((p) => {
        (p.tags || []).forEach((t) => usedTags.add(t));
        (p.customTags || []).forEach((t) => usedTags.add(t));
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

    const getTagLabel = (tagId) => {
        const preset = PRINT_TAG_MAP[tagId];
        if (preset) return `${preset.emoji} ${preset.label}`;
        return tagId; // カスタムタグはそのまま表示
    };

    const getTagColor = (tagId) => {
        const preset = PRINT_TAG_MAP[tagId];
        return preset?.color || '#6b7280';
    };

    const handleDelete = async (printId) => {
        if (!window.confirm('このプリントを削除しますか？')) return;
        setIsDeleting(true);

        if (isDemoMode) {
            await new Promise((r) => setTimeout(r, 500));
            setSelectedPrint(null);
            setIsDeleting(false);
            if (onPrintDeleted) onPrintDeleted();
            return;
        }

        try {
            await deletePrint(printId);
            setSelectedPrint(null);
            if (onPrintDeleted) onPrintDeleted();
        } catch (err) {
            console.error('削除エラー:', err);
            alert('削除に失敗しました: ' + err.message);
        } finally {
            setIsDeleting(false);
        }
    };

    if (isLoading) {
        return (
            <div className={styles.loading}>
                <div className={styles.spinner} />
                <p>プリントを読み込み中...</p>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* Title handled in App.jsx */}

            {/* タグフィルター */}
            <div className={styles.filterArea}>
                <div className={styles.filterScroll}>
                    <button
                        className={`${styles.filterChip} ${filterTag === 'all' ? styles.filterChipActive : ''}`}
                        onClick={() => setFilterTag('all')}
                    >
                        すべて
                        <span className={styles.filterCount}>{prints.length}</span>
                    </button>
                    {PRINT_TAGS.filter((t) => usedTags.has(t.id)).map((tag) => (
                        <button
                            key={tag.id}
                            className={`${styles.filterChip} ${filterTag === tag.id ? styles.filterChipActive : ''}`}
                            onClick={() => setFilterTag(tag.id)}
                            style={{ '--chip-color': tag.color }}
                        >
                            {tag.emoji} {tag.label}
                        </button>
                    ))}
                    {/* カスタムタグのフィルター */}
                    {[...usedTags].filter((t) => !PRINT_TAG_MAP[t]).map((tag) => (
                        <button
                            key={tag}
                            className={`${styles.filterChip} ${filterTag === tag ? styles.filterChipActive : ''}`}
                            onClick={() => setFilterTag(tag)}
                        >
                            🏷️ {tag}
                        </button>
                    ))}
                </div>
            </div>

            {/* ギャラリーグリッド */}
            {filteredPrints.length === 0 ? (
                <div className={styles.empty}>
                    <span className={styles.emptyIcon}>📸</span>
                    <p>プリントがありません</p>
                    <p className={styles.emptyHint}>「📸 プリント保存」タブからプリントを追加してください</p>
                </div>
            ) : (
                <div className={styles.grid}>
                    {filteredPrints.map((print) => (
                        <div
                            key={print.id}
                            className={styles.card}
                            onClick={() => setSelectedPrint(print)}
                        >
                            <div className={styles.cardImage}>
                                <img src={print.imageData} alt={print.title || 'プリント'} />
                            </div>
                            <div className={styles.cardBody}>
                                <h3 className={styles.cardTitle}>{print.title || '無題のプリント'}</h3>
                                <span className={styles.cardDate}>{formatDate(print.createdAt)}</span>
                                <div className={styles.cardTags}>
                                    {(print.tags || []).slice(0, 3).map((tagId) => (
                                        <span
                                            key={tagId}
                                            className={styles.cardTag}
                                            style={{ backgroundColor: getTagColor(tagId) + '20', color: getTagColor(tagId) }}
                                        >
                                            {getTagLabel(tagId)}
                                        </span>
                                    ))}
                                    {(print.customTags || []).slice(0, 2).map((tag) => (
                                        <span key={tag} className={styles.cardTag} style={{ backgroundColor: '#6b728020', color: '#6b7280' }}>
                                            {tag}
                                        </span>
                                    ))}
                                    {((print.tags?.length || 0) + (print.customTags?.length || 0)) > 5 && (
                                        <span className={styles.cardTagMore}>+{((print.tags?.length || 0) + (print.customTags?.length || 0)) - 5}</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* 詳細モーダル */}
            {selectedPrint && (
                <div className={styles.modalOverlay} onClick={() => setSelectedPrint(null)}>
                    <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                        <button className={styles.modalClose} onClick={() => setSelectedPrint(null)}>✕</button>

                        <div className={styles.modalImage}>
                            <img src={selectedPrint.imageData} alt={selectedPrint.title || 'プリント'} />
                        </div>

                        <div className={styles.modalBody}>
                            <h3 className={styles.modalTitle}>{selectedPrint.title || '無題のプリント'}</h3>
                            <span className={styles.modalDate}>📅 {formatDate(selectedPrint.createdAt)}</span>

                            {selectedPrint.childName && (
                                <span className={styles.modalChild}>👦 {selectedPrint.childName}</span>
                            )}

                            {selectedPrint.memo && (
                                <p className={styles.modalMemo}>{selectedPrint.memo}</p>
                            )}

                            <div className={styles.modalTags}>
                                {(selectedPrint.tags || []).map((tagId) => (
                                    <span
                                        key={tagId}
                                        className={styles.modalTag}
                                        style={{ backgroundColor: getTagColor(tagId) + '20', color: getTagColor(tagId), borderColor: getTagColor(tagId) + '40' }}
                                    >
                                        {getTagLabel(tagId)}
                                    </span>
                                ))}
                                {(selectedPrint.customTags || []).map((tag) => (
                                    <span key={tag} className={styles.modalTag} style={{ backgroundColor: '#6b728020', color: '#6b7280', borderColor: '#6b728040' }}>
                                        🏷️ {tag}
                                    </span>
                                ))}
                            </div>

                            <button
                                className={styles.deleteButton}
                                onClick={() => handleDelete(selectedPrint.id)}
                                disabled={isDeleting}
                            >
                                {isDeleting ? '削除中...' : '🗑️ 削除する'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

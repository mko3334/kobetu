import { useMemo, useState } from 'react';
import styles from '../styles/MonthlyReport.module.css';

/**
 * タグからテキストを取得
 */
const getTagText = (item) => (typeof item === 'string' ? item : item.tag);

/**
 * 月次レポート生成コンポーネント
 * 蓄積済みデータからテンプレートベースで印刷用レポートを自動生成
 */
export default function MonthlyReport({ child, records, goals, isDemoMode }) {
    // 利用可能な月リストを生成
    const months = useMemo(() => {
        if (!child) return [];
        const childRecords = records.filter((r) => r.childId === child.id);
        const monthSet = new Set();
        childRecords.forEach((r) => {
            const date = r.date || '';
            if (date.length >= 7) monthSet.add(date.slice(0, 7));
        });
        return [...monthSet].sort().reverse();
    }, [child, records]);

    const [selectedMonth, setSelectedMonth] = useState(() => months[0] || '');

    // 選択月のデータ集計
    const reportData = useMemo(() => {
        if (!child || !selectedMonth) return null;

        const monthRecords = records.filter(
            (r) => r.childId === child.id && (r.date || '').startsWith(selectedMonth)
        );

        // タグ集計（カテゴリ別+出現回数）
        const tagCounts = { can_do: {}, likes: {}, dislikes: {}, challenging: {} };
        monthRecords.forEach((rec) => {
            const a = rec.analysis || {};
            Object.keys(tagCounts).forEach((cat) => {
                (a[cat] || []).forEach((t) => {
                    const text = getTagText(t);
                    tagCounts[cat][text] = (tagCounts[cat][text] || 0) + 1;
                });
            });
        });

        // ソートして上位取得
        const sortedTags = (obj) =>
            Object.entries(obj)
                .sort((a, b) => b[1] - a[1])
                .map(([tag, count]) => ({ tag, count }));

        // 目標の達成状況
        const childGoals = (goals || []).filter((g) => g.childId === child?.id);

        return {
            recordCount: monthRecords.length,
            totalTags:
                Object.values(tagCounts).reduce(
                    (sum, obj) => sum + Object.keys(obj).length,
                    0
                ),
            can_do: sortedTags(tagCounts.can_do),
            likes: sortedTags(tagCounts.likes),
            dislikes: sortedTags(tagCounts.dislikes),
            challenging: sortedTags(tagCounts.challenging),
            activeGoals: childGoals.filter((g) => !g.completed),
            completedGoals: childGoals.filter((g) => g.completed),
        };
    }, [child, records, goals, selectedMonth]);

    const handlePrint = () => window.print();

    if (!child) {
        return (
            <div className={styles.container}>
                <div className={styles.empty}>
                    <p>児童データが指定されていません</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* ヘッダー（画面用） */}
            <div className={`${styles.header} ${styles.screenOnly}`}>
                <div>
                    <h2 className={styles.title}>📋 月次レポート</h2>
                    <p className={styles.description}>
                        蓄積データからレポートを自動生成
                        {isDemoMode && <span className={styles.demoBadge}>　🎭 デモ</span>}
                    </p>
                </div>
                <div className={styles.headerActions}>
                    {months.length > 0 && (
                        <select
                            className={styles.monthSelect}
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                        >
                            {months.map((m) => (
                                <option key={m} value={m}>
                                    {formatMonth(m)}
                                </option>
                            ))}
                        </select>
                    )}
                    {reportData && (
                        <button className={styles.printButton} onClick={handlePrint}>
                            🖨️ 印刷
                        </button>
                    )}
                </div>
            </div>

            {/* レポート本体（印刷対象） */}
            {!reportData || months.length === 0 ? (
                <div className={styles.empty}>
                    <p>📝 記録がまだありません</p>
                    <p className={styles.emptyHint}>記録を追加するとレポートが生成されます</p>
                </div>
            ) : (
                <div className={styles.report} id="printable-report">
                    {/* 印刷用ヘッダー */}
                    <div className={styles.printHeader}>
                        <h1 className={styles.printTitle}>個別療育 月次レポート</h1>
                        <div className={styles.printMeta}>
                            <span>👧 {child.name} さん</span>
                            <span>📅 {formatMonth(selectedMonth)}</span>
                            <span>📝 記録 {reportData.recordCount}件</span>
                        </div>
                    </div>

                    {/* サマリーカード */}
                    <div className={styles.summaryCards}>
                        <div className={styles.summaryCard}>
                            <span className={styles.summaryNumber}>{reportData.recordCount}</span>
                            <span className={styles.summaryLabel}>記録数</span>
                        </div>
                        <div className={styles.summaryCard}>
                            <span className={styles.summaryNumber}>{reportData.totalTags}</span>
                            <span className={styles.summaryLabel}>タグ数</span>
                        </div>
                        <div className={styles.summaryCard}>
                            <span className={styles.summaryNumber}>{reportData.can_do.length}</span>
                            <span className={styles.summaryLabel}>できたこと</span>
                        </div>
                        <div className={styles.summaryCard}>
                            <span className={styles.summaryNumber}>{reportData.completedGoals.length}</span>
                            <span className={styles.summaryLabel}>達成目標</span>
                        </div>
                    </div>

                    {/* マトリクスサマリー */}
                    <div className={styles.matrixSummary}>
                        <h3 className={styles.sectionTitle}>タグ一覧</h3>
                        <div className={styles.matrixGrid}>
                            <ReportSection
                                title="✅ できる"
                                items={reportData.can_do}
                                colorClass={styles.cellGreen}
                            />
                            <ReportSection
                                title="❤️ 好き"
                                items={reportData.likes}
                                colorClass={styles.cellPink}
                            />
                            <ReportSection
                                title="👎 嫌い"
                                items={reportData.dislikes}
                                colorClass={styles.cellOrange}
                            />
                            <ReportSection
                                title="❌ できない"
                                items={reportData.challenging}
                                colorClass={styles.cellPurple}
                            />
                        </div>
                    </div>

                    {/* 目標状況 */}
                    {(reportData.activeGoals.length > 0 || reportData.completedGoals.length > 0) && (
                        <div className={styles.goalsSection}>
                            <h3 className={styles.sectionTitle}>🎯 目標の状況</h3>
                            {reportData.completedGoals.length > 0 && (
                                <div className={styles.goalGroup}>
                                    <h4 className={styles.goalGroupTitle}>✅ 達成した目標</h4>
                                    <ul className={styles.goalItems}>
                                        {reportData.completedGoals.map((g) => (
                                            <li key={g.id} className={styles.goalDone}>
                                                {g.text}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {reportData.activeGoals.length > 0 && (
                                <div className={styles.goalGroup}>
                                    <h4 className={styles.goalGroupTitle}>🔥 取り組み中の目標</h4>
                                    <ul className={styles.goalItems}>
                                        {reportData.activeGoals.map((g) => (
                                            <li key={g.id} className={styles.goalActive}>
                                                {g.text}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function ReportSection({ title, items, colorClass }) {
    return (
        <div className={`${styles.matrixCell} ${colorClass}`}>
            <h4 className={styles.cellTitle}>{title}</h4>
            {items.length === 0 ? (
                <p className={styles.cellEmpty}>該当なし</p>
            ) : (
                <ul className={styles.cellList}>
                    {items.map((item, i) => (
                        <li key={i}>
                            {item.tag}
                            {item.count > 1 && (
                                <span className={styles.cellCount}>×{item.count}</span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function formatMonth(monthStr) {
    if (!monthStr) return '';
    const [y, m] = monthStr.split('-');
    return `${y}年${parseInt(m)}月`;
}

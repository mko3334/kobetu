import { useMemo, useState, useEffect } from 'react';
import { suggestFutureCareers } from '../lib/ai-analyzer';
import SkillMastery from './SkillMastery';
import styles from '../styles/GrowthTimeline.module.css';

/**
 * タグからテキストを取得（後方互換性: string / {tag, domain}）
 */
const getTagText = (item) => (typeof item === 'string' ? item : item.tag);

const DOMAIN_CONFIG = {
    learning: { label: '学習・知育', class: 'bgLearning', icon: '📝' },
    physical: { label: '運動・身体', class: 'bgPhysical', icon: '🏃' },
    life: { label: '生活・自立', class: 'bgLife', icon: '🏠' },
    social: { label: '社会性・対人', class: 'bgSocial', icon: '🤝' },
    art: { label: '表現・創作', class: 'bgArt', icon: '🎨' },
    other: { label: 'その他', class: 'bgOther', icon: '✨' },
};

/**
 * 成長ボード（旧タイムライン）表示コンポーネント
 * 記録を分析し、保護者にわかりやすい「成長バッジ」と「今月のまとめ」を表示
 */
export default function GrowthTimeline({ child, records, profile, onUpdateMastery, isDemoMode }) {
    const [milestoneFilter, setMilestoneFilter] = useState('all');
    const [careerData, setCareerData] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // 1. データの基礎処理（日付ソートとマイルストーン計算）
    const { timelineData, allMilestones, domainCounts } = useMemo(() => {
        if (!child) return { timelineData: [], allMilestones: [], domainCounts: {} };

        const childRecords = records
            .filter((r) => r.childId === child.id)
            .sort((a, b) => {
                const dateA = a.date || a.createdAt?.toISOString?.()?.slice(0, 10) || '';
                const dateB = b.date || b.createdAt?.toISOString?.()?.slice(0, 10) || '';
                return dateA.localeCompare(dateB);
            });

        const seenTags = {
            can_do: new Set(),
            likes: new Set(),
            dislikes: new Set(),
            challenging: new Set(),
        };

        const milestones = [];
        const counts = { learning: 0, physical: 0, life: 0, social: 0, art: 0, other: 0 };

        const processedTimeline = childRecords.map((rec) => {
            const currentMilestones = [];
            const analysis = rec.analysis || {};

            const checkNewTags = (tags, category, label, emoji) => {
                (tags || []).forEach((t) => {
                    const text = getTagText(t);
                    const domain = t.domain || 'other';

                    if (!seenTags[category].has(text)) {
                        seenTags[category].add(text);
                        const m = {
                            tag: text,
                            category,
                            label,
                            emoji,
                            domain,
                            date: rec.date || '日付不明',
                            recordId: rec.id
                        };
                        currentMilestones.push(m);
                        milestones.push(m);

                        // 「できた！」のドメインカウントを更新
                        if (category === 'can_do' && counts[domain] !== undefined) {
                            counts[domain]++;
                        }
                    }
                });
            };

            checkNewTags(analysis.can_do, 'can_do', 'できた！', '✨');
            checkNewTags(analysis.likes, 'likes', '好き', '❤️');
            // checkNewTags(analysis.dislikes, 'dislikes', '嫌い・苦手', '💔'); // Removed as per instruction
            // checkNewTags(analysis.challenging, 'challenging', 'できない', '💦'); // Removed as per instruction

            return { ...rec, milestones: currentMilestones };
        });

        // マイルストーンは新しい順に表示したいので逆順に
        return {
            timelineData: processedTimeline,
            allMilestones: [...milestones].reverse(),
            domainCounts: counts
        };
    }, [child, records]);

    // キャリア分析の実行
    const handleAnalyzeCareers = async () => {
        if (!child || timelineData.length === 0) return;
        setIsAnalyzing(true);
        try {
            const result = await suggestFutureCareers(child.name, timelineData);
            setCareerData(result);
        } catch (err) {
            console.error(err);
        } finally {
            setIsAnalyzing(false);
        }
    };

    // 2. 今月のサマリー計算
    const monthlySummary = useMemo(() => {
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        // const thisMonthRecords = timelineData.filter(r => (r.date || '').startsWith(currentMonth)); // Removed as per instruction
        const thisMonthMilestones = allMilestones.filter(m => (m.date || '').startsWith(currentMonth));

        return {
            monthLabel: `${now.getMonth() + 1}月`,
            newCanDo: thisMonthMilestones.filter(m => m.category === 'can_do').length,
            newLikes: thisMonthMilestones.length
            // totalRecords: thisMonthRecords.length // Removed as per instruction
        };
    }, [allMilestones]); // Changed dependency from [timelineData, allMilestones] to [allMilestones]

    // 3. タイムラインのグループ化
    const groupedByMonth = useMemo(() => {
        const groups = [];
        let currentMonth = '';

        [...timelineData].reverse().forEach((rec) => {
            const date = rec.date || '';
            const month = date.slice(0, 7);
            if (month !== currentMonth && month) {
                currentMonth = month;
                groups.push({ month, label: formatMonth(month), records: [] });
            }
            if (groups.length > 0) {
                groups[groups.length - 1].records.push(rec);
            }
        });

        return groups;
    }, [timelineData]);

    const filteredMilestones = useMemo(() => {
        if (milestoneFilter === 'all') return allMilestones;
        return allMilestones.filter(m => m.category === milestoneFilter);
    }, [allMilestones, milestoneFilter]);

    // 最大カウント取得（グラフのスケーリング用）
    const maxCount = Math.max(...Object.values(domainCounts), 1);

    if (!child) {
        return <div className={styles.container}><div className={styles.empty}><p>児童データが指定されていません</p></div></div>;
    }

    if (timelineData.length === 0) {
        return (
            <div className={styles.container}>
                <div className={styles.header}>
                    <h2 className={styles.title}>📈 成長ボード</h2>
                </div>
                <div className={styles.empty}>
                    <p>📝 成長の記録がまだありません</p>
                    <p className={styles.emptyHint}>「記録する」から日々の様子を追加してみましょう！</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h2 className={styles.title}>
                    <span>🚀 成長ボード</span>
                    {isDemoMode && <span className={styles.demoBadge}>🎭 デモ</span>}
                </h2>
                <p className={styles.description}>{child.name}くんの新しい発見と「できた！」のあしあと</p>
            </div>

            {/* ── 0. 習得確認表 (オプション) ── */}
            <SkillMastery profile={profile} onUpdateMastery={onUpdateMastery} />

            {/* ── 1. 今月のハイライト ── */}
            <section className={styles.summarySection}>
                <div className={`${styles.summaryCard} ${styles.cardGreen}`}>
                    <div className={styles.summaryHeader}>
                        <span className={styles.summaryTitle}>{monthlySummary.monthLabel}の「できた！」</span>
                        <span className={styles.summaryValue}>{monthlySummary.newCanDo}<small className={styles.summaryUnit}>件</small></span>
                    </div>
                    <p className={styles.summaryDesc}>新しくできるようになったことがこんなにあります！</p>
                </div>
                <div className={`${styles.summaryCard} ${styles.cardBlue}`}>
                    <div className={styles.summaryHeader}>
                        <span className={styles.summaryTitle}>{monthlySummary.monthLabel}の成長バッジ</span>
                        <span className={styles.summaryValue}>{monthlySummary.newLikes}<small className={styles.summaryUnit}>個</small></span>
                    </div>
                    <p className={styles.summaryDesc}>新しい興味や挑戦がどんどん増えていますね。</p>
                </div>
            </section>

            {/* ── 2. 分野別成長ステータス（グラフ） ── */}
            <section className={styles.chartSection}>
                <h3 className={styles.sectionTitle}>📊 分野別の成長ステータス</h3>
                <div className={styles.chartGrid}>
                    {Object.entries(DOMAIN_CONFIG).map(([key, config]) => (
                        <div key={key} className={styles.chartRow}>
                            <span className={styles.chartLabel}>{config.icon} {config.label}</span>
                            <div className={styles.progressBarBg}>
                                <div
                                    className={`${styles.progressBarFill} ${styles[config.class]}`}
                                    style={{ width: `${(domainCounts[key] / maxCount) * 100}%` }}
                                />
                            </div>
                            <span className={styles.chartValue}>{domainCounts[key]}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── 3. 将来の可能性（AIキャリア分析） ── */}
            <section className={styles.careerSection}>
                <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>🌠 未来への可能性サジェスト</h3>
                    {!careerData && (
                        <button
                            className={styles.analyzeButton}
                            onClick={handleAnalyzeCareers}
                            disabled={isAnalyzing}
                        >
                            {isAnalyzing ? '✨ AI分析中...' : '✨ 将来の活躍をAIが占う'}
                        </button>
                    )}
                </div>

                {careerData ? (
                    <div className={styles.careerContent}>
                        <p className={styles.insightText}>
                            {careerData.future_insight}
                        </p>
                        <div className={styles.careerGrid}>
                            {careerData.suggestions.map((s, i) => (
                                <div key={i} className={styles.careerCard}>
                                    <span className={styles.careerIcon}>{s.icon}</span>
                                    <h4 className={styles.careerArea}>{s.area}</h4>
                                    <p className={styles.careerReason}>{s.reason}</p>
                                </div>
                            ))}
                        </div>
                        <button
                            className={styles.analyzeButton}
                            onClick={handleAnalyzeCareers}
                            disabled={isAnalyzing}
                            style={{ marginTop: '24px' }}
                        >
                            {isAnalyzing ? '✨ 再分析中...' : '↻ 再分析する'}
                        </button>
                    </div>
                ) : !isAnalyzing && (
                    <p className={styles.description}>
                        日々の記録から抽出された強みを活かして、将来どのような分野で活躍できそうかをAIが分析します。
                    </p>
                )}
            </section>

            {/* ── 4. 成長バッジ（マイルストーン） ── */}
            <section className={styles.boardSection}>
                <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>🏆 成長バッジ</h3>
                    <div className={styles.filterTabs}>
                        <button
                            className={`${styles.filterTab} ${milestoneFilter === 'all' ? styles.filterTabActive : ''}`}
                            onClick={() => setMilestoneFilter('all')}
                        >すべて</button>
                        <button
                            className={`${styles.filterTab} ${milestoneFilter === 'can_do' ? styles.filterTabActive : ''}`}
                            onClick={() => setMilestoneFilter('can_do')}
                        >できた！</button>
                        <button
                            className={`${styles.filterTab} ${milestoneFilter === 'likes' ? styles.filterTabActive : ''}`}
                            onClick={() => setMilestoneFilter('likes')}
                        >好き</button>
                    </div>
                </div>

                <div className={styles.badgeGrid}>
                    {filteredMilestones.slice(0, 12).map((m, i) => (
                        <div key={i} className={`${styles.badgeCard} ${styles['badge' + capitalize(m.category)]}`}>
                            <span className={styles.badgeLabel}>{m.label}</span>
                            <span className={styles.badgeEmoji}>{m.emoji}</span>
                            <span className={styles.badgeText}>{m.tag}</span>
                            <span className={styles.badgeDate}>{formatDate(m.date)}</span>
                        </div>
                    ))}
                    {filteredMilestones.length === 0 && (
                        <div className={styles.empty} style={{ gridColumn: '1 / -1' }}>
                            該当する成長バッジがまだありません
                        </div>
                    )}
                </div>
            </section>

            {/* ── 5. 詳細履歴 ── */}
            <section className={styles.detailsSection}>
                <h3 className={styles.detailsTitle}>📖 成長のプロセス（詳細履歴）</h3>
                <div className={styles.timeline}>
                    {groupedByMonth.map((group) => (
                        <div key={group.month} className={styles.monthGroup}>
                            <div className={styles.monthHeader}>
                                <span className={styles.monthLabel}>{group.label}</span>
                            </div>

                            {group.records.map((rec) => (
                                <div key={rec.id} className={styles.entry}>
                                    <div className={styles.entryDot}>
                                        {rec.milestones.length > 0 ? (
                                            <span className={styles.milestoneDot}>⭐</span>
                                        ) : (
                                            <span className={styles.normalDot} />
                                        )}
                                    </div>
                                    <div className={styles.entryContent}>
                                        <div className={styles.entryDate}>{formatDateShort(rec.date)}</div>
                                        <p className={styles.entryText}>{rec.text}</p>

                                        {rec.analysis && (
                                            <div className={styles.tags}>
                                                {(rec.analysis.can_do || []).map((t, i) => (
                                                    <span key={`c${i}`} className={styles.tag}>✅ {getTagText(t)}</span>
                                                ))}
                                                {(rec.analysis.likes || []).map((t, i) => (
                                                    <span key={`l${i}`} className={styles.tag}>❤️ {getTagText(t)}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}

function formatMonth(monthStr) {
    if (!monthStr) return '';
    const [y, m] = monthStr.split('-');
    return `${y}年${parseInt(m)}月`;
}

function formatDate(dateStr) {
    if (!dateStr || dateStr === '日付不明') return dateStr;
    const [y, m, d] = dateStr.split('-');
    return `${y}年${parseInt(m)}月${parseInt(d)}日`;
}

function formatDateShort(dateStr) {
    if (!dateStr) return '日付不明';
    const [y, m, d] = dateStr.split('-');
    return `${parseInt(m)}月${parseInt(d)}日`;
}

function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1).replace(/_([a-z])/g, (_, l) => l.toUpperCase());
}

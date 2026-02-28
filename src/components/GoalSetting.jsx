import { useState, useEffect } from 'react';
import { suggestGoals } from '../lib/ai-analyzer';
import styles from '../styles/GoalSetting.module.css';

/**
 * 目標等設定 & 進捗トラッキングコンポーネント
 * - ニーズ/目標/課題 の追加・達成チェック・削除
 * - AIに過去の記録から提案してもらう機能
 * - デモモード時はデモ目標を表示（編集不可）
 */
export default function GoalSetting({
    child,
    goals,
    records = [],
    onAddGoal,
    onToggleGoal,
    onDeleteGoal,
    isDemoMode,
}) {
    const [showForm, setShowForm] = useState(false);
    // typeは 'needs', 'goal', 'challenge' のいずれか
    const [newGoal, setNewGoal] = useState({ text: '', type: 'goal', deadline: '' });
    // 'suggest' | 'all' | 'active' | 'completed'
    const [filter, setFilter] = useState('all');

    // AI提案用の状態
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [selectedSuggestions, setSelectedSuggestions] = useState(new Set());
    const [error, setError] = useState(null);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!newGoal.text.trim()) return;
        onAddGoal({
            childId: child.id,
            text: newGoal.text.trim(),
            type: newGoal.type,
            deadline: newGoal.deadline || null,
        });
        setNewGoal({ text: '', type: 'goal', deadline: '' });
        setShowForm(false);
    };

    const filteredGoals = (goals || []).filter((g) => {
        if (filter === 'active') return !g.completed;
        if (filter === 'completed') return g.completed;
        return true;
    });

    const activeCount = (goals || []).filter((g) => !g.completed).length;
    const completedCount = (goals || []).filter((g) => g.completed).length;

    // AI提案ハンドラ
    const handleSuggest = async () => {
        if (!child || records.length === 0) {
            alert('記録がありません。日々の記録を追加してからお試しください。');
            return;
        }

        if (isDemoMode) {
            setSuggestions([
                "ブロック遊びを通じて指先の巧緻性をさらに高める",
                "虫の絵本や図鑑を一緒に見て、少しずつ恐怖心を和らげる",
                "お絵かきでは好きな色（赤など）から自由に使って楽しむ"
            ]);
            setSelectedSuggestions(new Set());
            return;
        }

        setIsSuggesting(true);
        setError(null);
        try {
            const results = await suggestGoals(child.name, records);
            setSuggestions(results);
            setSelectedSuggestions(new Set());
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSuggesting(false);
        }
    };

    const toggleSuggestion = (suggestion) => {
        const newSelected = new Set(selectedSuggestions);
        if (newSelected.has(suggestion)) {
            newSelected.delete(suggestion);
        } else {
            newSelected.add(suggestion);
        }
        setSelectedSuggestions(newSelected);
    };

    const applySuggestionsToType = (targetType) => {
        if (selectedSuggestions.size === 0) return;

        Array.from(selectedSuggestions).forEach((s) => {
            onAddGoal({
                childId: child.id,
                text: s,
                type: targetType,
                deadline: null,
            });
        });

        // 追加後はチェックを外し、「すべて」タブや「未達成」タブへ移動するかそのままにする
        setSelectedSuggestions(new Set());
        setFilter('all');
    };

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
            <div className={styles.header}>
                <div>
                    <h2 className={styles.title}>🎯 目標・課題設定</h2>
                    <p className={styles.description}>
                        児童のニーズ、目標、課題をリスト化して進捗を管理
                        {isDemoMode && <span className={styles.demoBadge}>　🎭 デモ</span>}
                    </p>
                    {error && <p className={styles.errorText}>⚠️ {error}</p>}
                </div>
                {!isDemoMode && filter !== 'suggest' && (
                    <button
                        className={styles.addButton}
                        onClick={() => setShowForm(!showForm)}
                    >
                        {showForm ? '✕ 閉じる' : '＋ 新規追加'}
                    </button>
                )}
            </div>

            {/* 追加フォーム */}
            {showForm && !isDemoMode && filter !== 'suggest' && (
                <form className={styles.form} onSubmit={handleSubmit}>
                    <div className={styles.formRow}>
                        <input
                            type="text"
                            className={styles.formInput}
                            placeholder="内容を入力（例: 積み木で複雑な形を作れる）"
                            value={newGoal.text}
                            onChange={(e) => setNewGoal({ ...newGoal, text: e.target.value })}
                            autoFocus
                        />
                    </div>
                    <div className={styles.formRow}>
                        <select
                            className={styles.formSelect}
                            value={newGoal.type}
                            onChange={(e) => setNewGoal({ ...newGoal, type: e.target.value })}
                        >
                            <option value="needs">👨‍👩‍👧 ニーズ（保護者等）</option>
                            <option value="goal">🎯 目標</option>
                            <option value="challenge">⚠️ 課題</option>
                        </select>
                        <input
                            type="date"
                            className={styles.formDate}
                            value={newGoal.deadline}
                            onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
                            title="目標日（任意）"
                        />
                        <button type="submit" className={styles.formSubmit}>追加</button>
                    </div>
                </form>
            )}

            {/* フィルタータブ */}
            <div className={styles.filterTabs}>
                <button
                    className={`${styles.filterTab} ${filter === 'suggest' ? styles.filterTabActive : ''}`}
                    onClick={() => { setFilter('suggest'); setShowForm(false); }}
                >
                    ✨ AIの提案
                </button>
                <button
                    className={`${styles.filterTab} ${filter === 'all' ? styles.filterTabActive : ''}`}
                    onClick={() => setFilter('all')}
                >
                    すべて ({(goals || []).length})
                </button>
                <button
                    className={`${styles.filterTab} ${filter === 'active' ? styles.filterTabActive : ''}`}
                    onClick={() => setFilter('active')}
                >
                    🔥 未達成 ({activeCount})
                </button>
                <button
                    className={`${styles.filterTab} ${filter === 'completed' ? styles.filterTabActive : ''}`}
                    onClick={() => setFilter('completed')}
                >
                    ✅ 達成 ({completedCount})
                </button>
            </div>

            {/* AI提案タブの内容 */}
            {filter === 'suggest' && (
                <div className={styles.suggestArea}>
                    {!suggestions.length && !isSuggesting ? (
                        <div className={styles.empty}>
                            <p>過去の記録をAIが読み込み、今後の目標・課題を提案します。</p>
                            <button className={styles.suggestActionButton} onClick={handleSuggest}>
                                ✨ AIにプランを提案してもらう
                            </button>
                        </div>
                    ) : isSuggesting ? (
                        <div className={styles.empty}>
                            <p>✨ 過去の記録を分析中...</p>
                        </div>
                    ) : (
                        <div className={styles.suggestionsBox}>
                            <div className={styles.suggestionsHeader}>
                                <h4>✨ AIからの提案</h4>
                                <button
                                    className={styles.actionButtonSecondary}
                                    onClick={handleSuggest}
                                    disabled={isSuggesting}
                                >
                                    ↻ 再提案
                                </button>
                            </div>
                            <p className={styles.suggestionsDesc}>採用したい項目にチェックを入れ、カテゴリーを選んで追加してください。</p>

                            <ul className={styles.suggestionsList}>
                                {suggestions.map((s, idx) => (
                                    <li key={idx} className={styles.suggestionItem}>
                                        <label className={styles.suggestionLabel}>
                                            <input
                                                type="checkbox"
                                                checked={selectedSuggestions.has(s)}
                                                onChange={() => toggleSuggestion(s)}
                                            />
                                            <span>{s}</span>
                                        </label>
                                    </li>
                                ))}
                            </ul>

                            <div className={styles.suggestionsActions}>
                                <button
                                    className={`${styles.applyBtn} ${styles.typeNeeds}`}
                                    onClick={() => applySuggestionsToType('needs')}
                                    disabled={selectedSuggestions.size === 0}
                                >
                                    👨‍👩‍👧 ニーズに追加
                                </button>
                                <button
                                    className={`${styles.applyBtn} ${styles.typeGoal}`}
                                    onClick={() => applySuggestionsToType('goal')}
                                    disabled={selectedSuggestions.size === 0}
                                >
                                    🎯 目標に追加
                                </button>
                                <button
                                    className={`${styles.applyBtn} ${styles.typeChallenge}`}
                                    onClick={() => applySuggestionsToType('challenge')}
                                    disabled={selectedSuggestions.size === 0}
                                >
                                    ⚠️ 課題に追加
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* 目標リスト (suggest以外のタブ) */}
            {filter !== 'suggest' && (
                filteredGoals.length === 0 ? (
                    <div className={styles.empty}>
                        <p>{filter === 'all' ? '設定された項目がまだありません' : '該当する項目はありません'}</p>
                        {filter === 'all' && !isDemoMode && (
                            <p className={styles.emptyHint}>「＋ 新規追加」や「✨ AIの提案」から始めてみましょう</p>
                        )}
                    </div>
                ) : (
                    <ul className={styles.goalList}>
                        {filteredGoals.map((goal) => (
                            <li key={goal.id} className={`${styles.goalItem} ${goal.completed ? styles.goalCompleted : ''}`}>
                                <button
                                    className={styles.checkButton}
                                    onClick={() => !isDemoMode && onToggleGoal(goal.id, !goal.completed)}
                                    disabled={isDemoMode}
                                    title={goal.completed ? '未達成に戻す' : '達成済みにする'}
                                >
                                    {goal.completed ? '✅' : '⬜'}
                                </button>
                                <div className={styles.goalContent}>
                                    <span className={styles.goalText}>{goal.text}</span>
                                    <div className={styles.goalMeta}>
                                        <span className={`${styles.goalType} ${styles['bgType' + goal.type]}`}>
                                            {formatTypeLabel(goal.type)}
                                        </span>
                                        {goal.memo && (
                                            <span className={styles.goalMemo}>
                                                📝 {goal.memo}
                                            </span>
                                        )}
                                        {goal.deadline && (
                                            <span className={styles.goalDeadline}>
                                                📅 日付目安: {formatDeadline(goal.deadline)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                {!isDemoMode && (
                                    <button
                                        className={styles.deleteButton}
                                        onClick={() => onDeleteGoal(goal.id)}
                                        title="削除"
                                    >
                                        🗑️
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                )
            )}
        </div>
    );
}

function formatDeadline(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${parseInt(m)}/${parseInt(d)}`;
}

function formatTypeLabel(type) {
    switch (type) {
        case 'needs': return '👨‍👩‍👧 ニーズ';
        case 'goal': return '🎯 目標';
        case 'challenge': return '⚠️ 課題';
        default: return type === 'short' ? '🏃 短期' : type === 'long' ? '🏔️ 長期' : '📌 その他';
    }
}

import { useState, useMemo } from 'react';
import styles from '../styles/SkillMastery.module.css';

const HIRAGANA = [
    ['あ', 'い', 'う', 'え', 'お'],
    ['か', 'き', 'く', 'け', 'こ'],
    ['さ', 'し', 'す', 'せ', 'そ'],
    ['た', 'ち', 'つ', 'て', 'と'],
    ['な', 'に', 'ぬ', 'ね', 'の'],
    ['は', 'ひ', 'ふ', 'へ', 'ほ'],
    ['ま', 'み', 'む', 'め', 'も'],
    ['や', ' ', 'ゆ', ' ', 'よ'],
    ['ら', 'り', 'る', 'れ', 'ろ'],
    ['わ', ' ', 'を', ' ', 'ん']
];

const KATAKANA = [
    ['ア', 'イ', 'ウ', 'エ', 'オ'],
    ['カ', 'キ', 'ク', 'ケ', 'コ'],
    ['サ', 'シ', 'ス', 'セ', 'ソ'],
    ['タ', 'チ', 'ツ', 'テ', 'ト'],
    ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'],
    ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'],
    ['マ', 'ミ', 'ム', 'メ', 'モ'],
    ['ヤ', ' ', 'ユ', ' ', 'ヨ'],
    ['ラ', 'リ', 'ル', 'レ', 'ロ'],
    ['ワ', ' ', 'ヲ', ' ', 'ン']
];

const MATH_OPERATIONS = [
    { id: 'addition', label: 'たし算', icon: '➕' },
    { id: 'subtraction', label: 'ひき算', icon: '➖' },
    { id: 'multiplication', label: 'かけ算', icon: '✖️' },
    { id: 'division', label: 'わり算', icon: '➗' },
];

/**
 * 習得確認表コンポーネント
 */
export default function SkillMastery({ profile, onUpdateMastery }) {
    if (!profile) return null;

    const mastery = profile.mastery || {};

    // 進行度の計算
    const getProgress = (category, total) => {
        const count = (mastery[category] || []).length;
        const percent = Math.round((count / total) * 100);
        return { count, percent };
    };

    const hiraganaTotal = HIRAGANA.flat().filter(c => c !== ' ').length;
    const katakanaTotal = KATAKANA.flat().filter(c => c !== ' ').length;
    const mathTotal = MATH_OPERATIONS.length;

    const hiraganaProgress = getProgress('hiragana', hiraganaTotal);
    const katakanaProgress = getProgress('katakana', katakanaTotal);
    const mathProgress = getProgress('math', mathTotal);

    const toggleSkill = (category, item) => {
        const current = mastery[category] || [];
        const next = current.includes(item)
            ? current.filter(i => i !== item)
            : [...current, item];

        onUpdateMastery({
            ...mastery,
            [category]: next
        });
    };

    return (
        <div className={styles.masteryContainer}>
            {profile.showHiragana && (
                <div className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h3 className={styles.sectionTitle}>📝 あいうえお表 (ひらがな)</h3>
                        <div className={styles.progressBadge}>
                            習得度: <span className={styles.percent}>{hiraganaProgress.percent}%</span>
                            <small className={styles.count}>({hiraganaProgress.count}/{hiraganaTotal})</small>
                        </div>
                    </div>
                    <div className={styles.syllabaryGrid}>
                        {HIRAGANA.map((row, rowIndex) => (
                            <div key={rowIndex} className={styles.syllabaryRow}>
                                {row.map((char, charIndex) => (
                                    char === ' ' ? (
                                        <div key={charIndex} className={styles.emptyCell} />
                                    ) : (
                                        <button
                                            key={charIndex}
                                            className={`${styles.cell} ${mastery.hiragana?.includes(char) ? styles.cellMastered : ''}`}
                                            onClick={() => toggleSkill('hiragana', char)}
                                        >
                                            {char}
                                        </button>
                                    )
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {profile.showKatakana && (
                <div className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h3 className={styles.sectionTitle}>📝 アイウエオ表 (カタカナ)</h3>
                        <div className={styles.progressBadge}>
                            習得度: <span className={styles.percent}>{katakanaProgress.percent}%</span>
                            <small className={styles.count}>({katakanaProgress.count}/{katakanaTotal})</small>
                        </div>
                    </div>
                    <div className={styles.syllabaryGrid}>
                        {KATAKANA.map((row, rowIndex) => (
                            <div key={rowIndex} className={styles.syllabaryRow}>
                                {row.map((char, charIndex) => (
                                    char === ' ' ? (
                                        <div key={charIndex} className={styles.emptyCell} />
                                    ) : (
                                        <button
                                            key={charIndex}
                                            className={`${styles.cell} ${mastery.katakana?.includes(char) ? styles.cellMastered : ''}`}
                                            onClick={() => toggleSkill('katakana', char)}
                                        >
                                            {char}
                                        </button>
                                    )
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {profile.showMath && (
                <div className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h3 className={styles.sectionTitle}>🧮 算数チェック表</h3>
                        <div className={styles.progressBadge}>
                            習得度: <span className={styles.percent}>{mathProgress.percent}%</span>
                            <small className={styles.count}>({mathProgress.count}/{mathTotal})</small>
                        </div>
                    </div>
                    <div className={styles.mathGrid}>
                        {MATH_OPERATIONS.map((op) => (
                            <button
                                key={op.id}
                                className={`${styles.mathCard} ${mastery.math?.includes(op.id) ? styles.mathCardMastered : ''}`}
                                onClick={() => toggleSkill('math', op.id)}
                            >
                                <span className={styles.mathIcon}>{op.icon}</span>
                                <span className={styles.mathLabel}>{op.label}</span>
                                <div className={styles.checkIcon}>
                                    {mastery.math?.includes(op.id) ? '✅' : '⬜'}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

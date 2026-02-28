import { useState, useEffect } from 'react';
import styles from '../styles/ChildProfile.module.css';

/**
 * 児童プロフィール表示・編集コンポーネント
 * 常に画面上部に表示され、保護者ニーズを管理する（目標・課題はGoalSettingタブへ移行）
 */
export default function ChildProfile({
    child,
    profile,
    onSave,
    isDemoMode
}) {
    const [localProfile, setLocalProfile] = useState({
        parentNeeds: '',
        showHiragana: false,
        showKatakana: false,
        showMath: false
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [error, setError] = useState(null);
    // 親からプロフィールが渡されたらローカルstateに反映
    useEffect(() => {
        if (profile) {
            setLocalProfile({
                parentNeeds: profile.parentNeeds || '',
                showHiragana: profile.showHiragana || false,
                showKatakana: profile.showKatakana || false,
                showMath: profile.showMath || false,
            });
        } else {
            setLocalProfile({
                parentNeeds: '',
                showHiragana: false,
                showKatakana: false,
                showMath: false
            });
        }
    }, [profile]);

    const handleSave = async () => {
        if (!child) return;

        if (isDemoMode) {
            setIsSaved(true);
            setTimeout(() => setIsSaved(false), 2000);
            return;
        }

        if (!onSave) return;

        setIsSaving(true);
        setError(null);
        try {
            await onSave(child.id, localProfile);
            setIsSaved(true);
            setTimeout(() => setIsSaved(false), 2000);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    if (!child) return null;

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h3 className={styles.title}>
                    👤 {child.name} さんの情報
                    {child.age != null && <span className={styles.age}>（{child.age}歳）</span>}
                </h3>
                <div className={styles.actions}>
                    {error && <span className={styles.error}>⚠️ {error}</span>}
                    {isSaved && <span className={styles.saved}>✅ 保存しました</span>}

                    <button
                        className={styles.saveButton}
                        onClick={handleSave}
                        disabled={isSaving}
                    >
                        {isSaving ? '保存中...' : '💾 保存'}
                    </button>
                </div>
            </div>

            <div className={styles.gridSingle}>
                <ProfileField
                    label="👨‍👩‍👧 保護者からのニーズ・要望など"
                    placeholder="例：手先の器用さを伸ばしてほしい..."
                    value={localProfile.parentNeeds}
                    onChange={(v) => setLocalProfile(prev => ({ ...prev, parentNeeds: v }))}
                    colorClass={styles.fieldPurple}
                />
            </div>

            <div className={styles.settingsSection}>
                <h4 className={styles.sectionTitle}>⚙️ 成長ボードの表示設定</h4>
                <div className={styles.checkboxGrid}>
                    <label className={styles.checkboxLabel}>
                        <input
                            type="checkbox"
                            checked={localProfile.showHiragana}
                            onChange={(e) => setLocalProfile(prev => ({ ...prev, showHiragana: e.target.checked }))}
                        />
                        あいうえお表を表示
                    </label>
                    <label className={styles.checkboxLabel}>
                        <input
                            type="checkbox"
                            checked={localProfile.showKatakana}
                            onChange={(e) => setLocalProfile(prev => ({ ...prev, showKatakana: e.target.checked }))}
                        />
                        カタカナ表を表示
                    </label>
                    <label className={styles.checkboxLabel}>
                        <input
                            type="checkbox"
                            checked={localProfile.showMath}
                            onChange={(e) => setLocalProfile(prev => ({ ...prev, showMath: e.target.checked }))}
                        />
                        算数チェック表を表示
                    </label>
                </div>
            </div>
        </div>
    );
}

function ProfileField({ label, placeholder, value, onChange, colorClass }) {
    return (
        <div className={`${styles.field} ${colorClass}`}>
            <label className={styles.label}>{label}</label>
            <textarea
                className={styles.textarea}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                rows={2}
            />
        </div>
    );
}

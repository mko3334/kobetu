import { useState, useRef } from 'react';
import { savePrint } from '../services/printsService';
import { PRINT_TAGS } from '../constants/printTags';
import styles from '../styles/PrintRecord.module.css';

// 画像を最大幅1200pxにリサイズしてBase64に変換
function resizeImage(file, maxWidth = 1200) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(1, maxWidth / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = img.width * scale;
                canvas.height = img.height * scale;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.8));
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

export default function PrintRecord({ children, onPrintSaved, isDemoMode }) {
    const [imageData, setImageData] = useState(null);
    const [title, setTitle] = useState('');
    const [memo, setMemo] = useState('');
    const [selectedTags, setSelectedTags] = useState([]);
    const [customTag, setCustomTag] = useState('');
    const [customTags, setCustomTags] = useState([]);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);
    const [savedSuccess, setSavedSuccess] = useState(false);
    const fileInputRef = useRef(null);

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError(null);
        setSavedSuccess(false);

        // ファイルサイズチェック（10MB制限）
        if (file.size > 10 * 1024 * 1024) {
            setError('画像ファイルのサイズが大きすぎます（10MB以下にしてください）');
            return;
        }

        try {
            const resized = await resizeImage(file);
            setImageData(resized);
        } catch {
            setError('画像の読み込みに失敗しました');
        }
    };

    const toggleTag = (tagId) => {
        setSelectedTags((prev) =>
            prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
        );
    };

    const addCustomTag = () => {
        const trimmed = customTag.trim();
        if (!trimmed) return;
        if (customTags.includes(trimmed)) {
            setCustomTag('');
            return;
        }
        setCustomTags((prev) => [...prev, trimmed]);
        setCustomTag('');
    };

    const removeCustomTag = (tag) => {
        setCustomTags((prev) => prev.filter((t) => t !== tag));
    };

    const handleCustomTagKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addCustomTag();
        }
    };

    const handleSave = async () => {
        if (!imageData) {
            setError('画像を選択してください');
            return;
        }
        if (selectedTags.length === 0 && customTags.length === 0) {
            setError('少なくとも1つのタグを選択してください');
            return;
        }

        setIsSaving(true);
        setError(null);

        const childId = children?.[0]?.id || null;
        const childName = children?.[0]?.name || null;

        // デモモード
        if (isDemoMode) {
            await new Promise((r) => setTimeout(r, 800));
            setSavedSuccess(true);
            resetForm();
            setIsSaving(false);
            if (onPrintSaved) onPrintSaved();
            return;
        }

        try {
            await savePrint({
                childId,
                childName,
                imageData,
                title: title.trim() || '無題のプリント',
                tags: selectedTags,
                customTags,
                memo: memo.trim(),
                date: new Date().toISOString().split('T')[0],
            });
            setSavedSuccess(true);
            resetForm();
            if (onPrintSaved) onPrintSaved();
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const resetForm = () => {
        setImageData(null);
        setTitle('');
        setMemo('');
        setSelectedTags([]);
        setCustomTag('');
        setCustomTags([]);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleReset = () => {
        resetForm();
        setError(null);
        setSavedSuccess(false);
    };

    return (
        <div className={styles.container}>
            {/* Title handled in App.jsx */}

            {isDemoMode && (
                <div className={styles.demoHint}>
                    <span>🎭 デモモード中です。保存はシミュレーションされます。</span>
                </div>
            )}

            {/* エラー表示 */}
            {error && <div className={styles.error}>⚠️ {error}</div>}

            {/* 成功メッセージ */}
            {savedSuccess && (
                <div className={styles.success}>
                    ✅ {isDemoMode ? '（デモ）プリントを保存しました！' : 'プリントを保存しました！'}
                </div>
            )}

            {/* 画像選択 */}
            <div className={styles.field}>
                <label className={styles.label}>プリントの画像</label>
                <div className={styles.uploadArea}>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleFileChange}
                        className={styles.fileInput}
                        id="print-file-input"
                    />
                    <label htmlFor="print-file-input" className={styles.uploadLabel}>
                        {imageData ? (
                            <div className={styles.previewWrapper}>
                                <img src={imageData} alt="プレビュー" className={styles.preview} />
                                <div className={styles.previewOverlay}>
                                    <span>📷 画像を変更</span>
                                </div>
                            </div>
                        ) : (
                            <div className={styles.uploadPlaceholder}>
                                <span className={styles.uploadIcon}>📷</span>
                                <span className={styles.uploadText}>写真を撮る / 画像を選択</span>
                                <span className={styles.uploadHint}>タップしてカメラを起動、またはファイルを選択</span>
                            </div>
                        )}
                    </label>
                </div>
            </div>

            {/* タイトル入力 */}
            <div className={styles.field}>
                <label className={styles.label}>タイトル（任意）</label>
                <input
                    type="text"
                    className={styles.input}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="例：さんすうドリル P.12"
                    disabled={isSaving}
                />
            </div>

            {/* タグ選択 */}
            <div className={styles.field}>
                <label className={styles.label}>タグを選択</label>
                <div className={styles.tagGrid}>
                    {PRINT_TAGS.map((tag) => (
                        <button
                            key={tag.id}
                            type="button"
                            className={`${styles.tagChip} ${selectedTags.includes(tag.id) ? styles.tagChipSelected : ''}`}
                            onClick={() => toggleTag(tag.id)}
                            style={{
                                '--tag-color': tag.color,
                                '--tag-bg': tag.color + '15',
                                '--tag-border': tag.color + '40',
                            }}
                            disabled={isSaving}
                        >
                            <span className={styles.tagEmoji}>{tag.emoji}</span>
                            <span>{tag.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* カスタムタグ */}
            <div className={styles.field}>
                <label className={styles.label}>カスタムタグ（任意）</label>
                <div className={styles.customTagInput}>
                    <input
                        type="text"
                        className={styles.input}
                        value={customTag}
                        onChange={(e) => setCustomTag(e.target.value)}
                        onKeyDown={handleCustomTagKeyDown}
                        placeholder="タグを入力してEnter"
                        disabled={isSaving}
                    />
                    <button
                        type="button"
                        className={styles.addTagButton}
                        onClick={addCustomTag}
                        disabled={!customTag.trim() || isSaving}
                    >
                        ＋
                    </button>
                </div>
                {customTags.length > 0 && (
                    <div className={styles.customTagList}>
                        {customTags.map((tag) => (
                            <span key={tag} className={styles.customTagChip}>
                                {tag}
                                <button
                                    type="button"
                                    className={styles.removeTag}
                                    onClick={() => removeCustomTag(tag)}
                                >
                                    ×
                                </button>
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* メモ入力 */}
            <div className={styles.field}>
                <label className={styles.label}>メモ（任意）</label>
                <textarea
                    className={styles.textarea}
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="例：全問正解！よくできました"
                    rows={3}
                    disabled={isSaving}
                />
            </div>

            {/* ボタン */}
            <div className={styles.buttonGroup}>
                <button
                    className={styles.saveButton}
                    onClick={handleSave}
                    disabled={isSaving || !imageData}
                >
                    {isSaving ? (
                        <span className={styles.loading}>
                            <span className={styles.spinner} />
                            保存中...
                        </span>
                    ) : (
                        '💾 保存する'
                    )}
                </button>
                <button className={styles.resetButton} onClick={handleReset} disabled={isSaving}>
                    🔄 リセット
                </button>
            </div>
        </div>
    );
}

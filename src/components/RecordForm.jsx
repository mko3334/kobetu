import { useState, useRef } from 'react';
import { analyzeRecord } from '../lib/ai-analyzer';
import { saveRecord } from '../services/recordsService';
import { addGoal } from '../services/goalsService';
import TagDisplay from './TagDisplay';
import styles from '../styles/RecordForm.module.css';

// デモ用サンプル分析結果
const DEMO_ANALYSIS = {
    extracted_text: '今日は積み木で高いタワーを作ることができました！途中で崩れても諦めずに何度も挑戦していました。お絵かきは途中で「できない」と言って泣いてしまいました。',
    can_do: ['積み木で高いタワーを作る', '友達と協力して遊ぶ'],
    likes: ['積み木遊び', '砂場遊び', '友達との共同作業'],
    dislikes: ['お絵かき', '虫'],
    challenging: ['お絵かきで思い通りに描くこと', 'ハサミを使った細かい作業'],
    summary: '積み木遊びで粘り強さを発揮。お絵かきや工作など手先を使う活動に苦手意識があります。',
};
const DEMO_TEXT = '今日は積み木で高いタワーを作ることができました！途中で崩れても諦めずに何度も挑戦していました。お絵かきは途中で「できない」と言って泣いてしまいました。';

export default function RecordForm({ children, onRecordSaved, isDemoMode }) {
    const [text, setText] = useState('');
    const [selectedChildId, setSelectedChildId] = useState(children && children.length === 1 ? children[0].id : '');
    const [imageFile, setImageFile] = useState(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState('');
    const fileInputRef = useRef(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);
    const [savedSuccess, setSavedSuccess] = useState(false);

    // 画像選択ハンドラ
    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // 画像ファイルかチェック
        if (!file.type.startsWith('image/')) {
            setError('画像ファイルを選択してください');
            return;
        }

        setImageFile(file);

        // プレビュー用URLの生成
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreviewUrl(reader.result);
        };
        reader.readAsDataURL(file);

        setError(null);
        setAnalysisResult(null); // 再分析を促すため結果をクリア
    };

    // 画像選択のクリア
    const handleClearImage = () => {
        setImageFile(null);
        setImagePreviewUrl('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleAnalyze = async () => {
        if (!text.trim() && !imageFile) {
            setError('記録（テキスト）を入力するか、日報の画像を選択してください');
            return;
        }
        setError(null);
        setIsAnalyzing(true);
        setAnalysisResult(null);
        setSavedSuccess(false);

        // デモモード：サンプル結果を返す
        if (isDemoMode) {
            await new Promise((r) => setTimeout(r, 1500));
            setAnalysisResult(DEMO_ANALYSIS);
            if (DEMO_ANALYSIS.extracted_text && !text.trim()) {
                setText(DEMO_ANALYSIS.extracted_text);
            }
            setIsAnalyzing(false);
            return;
        }

        try {
            const result = await analyzeRecord(text, imagePreviewUrl || null);
            setAnalysisResult(result);

            // AIが画像からテキストを抽出した場合は、テキストエリアにセットまたは追記
            if (result.extracted_text && result.extracted_text !== text) {
                setText(result.extracted_text);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleSave = async () => {
        if (!analysisResult) return;
        setIsSaving(true);
        setError(null);

        // デモモード：保存演出のみ
        if (isDemoMode) {
            await new Promise((r) => setTimeout(r, 800));
            setSavedSuccess(true);
            handleReset(); // リセットして空にする
            setSavedSuccess(true); // リセット後に再度表示（簡易的）
            if (onRecordSaved) onRecordSaved();
            setIsSaving(false);
            return;
        }

        try {
            await saveRecord({
                text: text || analysisResult.extracted_text || '',
                childId: selectedChildId || null,
                childName: children.find((c) => c.id === selectedChildId)?.name || null,
                analysis: analysisResult,
                date: new Date().toISOString().split('T')[0],
            });

            // AIが抽出した将来の目標があれば自動登録
            if (analysisResult.future_goals && analysisResult.future_goals.length > 0 && selectedChildId) {
                for (const goalText of analysisResult.future_goals) {
                    await addGoal({
                        childId: selectedChildId,
                        text: goalText,
                        type: 'goal',
                        memo: 'ツリー通信より',
                        deadline: null
                    });
                }
            }

            setSavedSuccess(true);
            handleReset();
            setSavedSuccess(true);
            if (onRecordSaved) onRecordSaved();
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = () => {
        setText('');
        setAnalysisResult(null);
        setError(null);
        setSavedSuccess(false);
        handleClearImage();
    };

    // デモ用：サンプルテキストを入力
    const handleFillDemo = () => {
        setText(DEMO_TEXT);
        setSelectedChildId(children[0]?.id || '');
        setAnalysisResult(null);
        setSavedSuccess(false);
        setError(null);
    };

    return (
        <div className={styles.container}>
            <h2 className={styles.title}>📝 日常記録を入力</h2>

            {/* デモモード：サンプル入力ボタン */}
            {isDemoMode && (
                <div className={styles.demoHint}>
                    <span>🎭 デモモード中です。</span>
                    <button className={styles.demoFillButton} onClick={handleFillDemo}>
                        サンプルテキストを入力する
                    </button>
                </div>
            )}

            {/* 児童選択 - 候補が複数ある場合のみ表示 */}
            {children && children.length > 1 && (
                <div className={styles.field}>
                    <label className={styles.label}>対象の子ども</label>
                    <select
                        className={styles.select}
                        value={selectedChildId}
                        onChange={(e) => setSelectedChildId(e.target.value)}
                    >
                        <option value="">選択してください（任意）</option>
                        {children.map((child) => (
                            <option key={child.id} value={child.id}>
                                {child.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* 画像アップロード（日報からの読み取り） */}
            <div className={styles.field}>
                <label className={styles.label}>日報をカメラで撮影してテキスト化</label>
                <div className={styles.imageUploadArea}>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        ref={fileInputRef}
                        className={styles.fileInput}
                        id="report-image-upload"
                        disabled={isAnalyzing || isSaving}
                    />
                    <label htmlFor="report-image-upload" className={styles.uploadLabel}>
                        📷 写真を選択または撮影
                    </label>
                    {imagePreviewUrl && (
                        <div className={styles.imagePreviewContainer}>
                            <img src={imagePreviewUrl} alt="プレビュー" className={styles.imagePreview} />
                            <button
                                type="button"
                                className={styles.clearImageBtn}
                                onClick={handleClearImage}
                                disabled={isAnalyzing || isSaving}
                            >
                                ✕ 削除
                            </button>
                        </div>
                    )}
                </div>
                <p className={styles.helpText}>※画像から文字を読み取り、自動で内容を抽出します。</p>
            </div>

            {/* テキスト入力 */}
            <div className={styles.field}>
                <label className={styles.label}>記録内容</label>
                <textarea
                    className={styles.textarea}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="画像から読み取ったテキストがここに入ります（直接入力も可能です）"
                    rows={5}
                    disabled={isAnalyzing || isSaving}
                />
                <div className={styles.charCount}>{text.length} 文字</div>
            </div>

            {/* エラー表示 */}
            {error && <div className={styles.error}>⚠️ {error}</div>}

            {/* 成功メッセージ */}
            {savedSuccess && (
                <div className={styles.success}>
                    ✅ {isDemoMode ? '（デモ）記録を保存しました！' : '記録を保存しました！'}
                </div>
            )}

            {/* ボタン */}
            <div className={styles.buttonGroup}>
                <button
                    className={styles.analyzeButton}
                    onClick={handleAnalyze}
                    disabled={isAnalyzing || isSaving || (!text.trim() && !imageFile)}
                >
                    {isAnalyzing ? (
                        <span className={styles.loading}>
                            <span className={styles.spinner} />
                            {isDemoMode ? 'デモ分析中...' : 'AI分析中...'}
                        </span>
                    ) : (
                        isDemoMode ? '🎭 デモ分析する' : '🤖 AI分析する'
                    )}
                </button>

                {analysisResult && (
                    <>
                        <button
                            className={styles.saveButton}
                            onClick={handleSave}
                            disabled={isSaving}
                        >
                            {isSaving ? '保存中...' : '💾 保存する'}
                        </button>
                        <button className={styles.resetButton} onClick={handleReset}>
                            🔄 リセット
                        </button>
                    </>
                )}
            </div>

            {/* AI分析結果 */}
            {analysisResult && (
                <div className={styles.resultSection}>
                    <h3 className={styles.resultTitle}>
                        🎯 {isDemoMode ? 'デモ分析結果' : 'AI分析結果'}
                    </h3>
                    {analysisResult.summary && (
                        <p className={styles.summary}>{analysisResult.summary}</p>
                    )}
                    <TagDisplay analysis={analysisResult} />
                </div>
            )}
        </div>
    );
}

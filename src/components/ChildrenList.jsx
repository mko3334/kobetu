import { useState } from 'react';
import { addChild } from '../services/childrenService';
import { auth } from '../lib/firebase';
import styles from '../styles/ChildrenList.module.css';

export default function ChildrenList({ children, onChildAdded }) {
    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState('');
    const [age, setAge] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('名前を入力してください');
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            // Firebase IDトークンを取得
            const user = auth.currentUser;
            const idToken = user ? await user.getIdToken() : null;

            await addChild(
                {
                    name: name.trim(),
                    age: age ? parseInt(age, 10) : null,
                },
                idToken
            );

            setName('');
            setAge('');
            setShowForm(false);
            if (onChildAdded) onChildAdded();
        } catch (err) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h2 className={styles.title}>👦 児童一覧</h2>
                <button
                    className={styles.addButton}
                    onClick={() => setShowForm(!showForm)}
                >
                    {showForm ? '✕ キャンセル' : '＋ 追加'}
                </button>
            </div>

            {/* 追加フォーム */}
            {showForm && (
                <form className={styles.form} onSubmit={handleSubmit}>
                    <div className={styles.formRow}>
                        <input
                            className={styles.input}
                            type="text"
                            placeholder="名前"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            disabled={isSubmitting}
                        />
                        <input
                            className={styles.input}
                            type="number"
                            placeholder="年齢（任意）"
                            value={age}
                            onChange={(e) => setAge(e.target.value)}
                            min="0"
                            max="18"
                            disabled={isSubmitting}
                        />
                        <button
                            className={styles.submitButton}
                            type="submit"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? '登録中...' : '登録'}
                        </button>
                    </div>
                    {error && <p className={styles.error}>⚠️ {error}</p>}
                </form>
            )}

            {/* 児童リスト */}
            {children.length === 0 ? (
                <div className={styles.empty}>
                    <p>児童が登録されていません</p>
                    <p className={styles.emptyHint}>「＋ 追加」から登録してください</p>
                </div>
            ) : (
                <div className={styles.list}>
                    {children.map((child) => (
                        <div key={child.id} className={styles.childCard}>
                            <div className={styles.avatar}>
                                {child.name.charAt(0)}
                            </div>
                            <div className={styles.childInfo}>
                                <span className={styles.childName}>{child.name}</span>
                                {child.age != null && (
                                    <span className={styles.childAge}>{child.age}歳</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

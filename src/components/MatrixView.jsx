import React, { useState, useMemo } from 'react';
import styles from '../styles/MatrixView.module.css';
import { updateRecord } from '../services/recordsService';

// 各領域名に対応する属性（trueの場合、その属性を持つように更新する）
const REGION_CATEGORIES = {
    likesOnly: { likes: true, can_do: false, needs: false, dislikes: false, challenging: false },
    canDoOnly: { likes: false, can_do: true, needs: false, dislikes: false, challenging: false },
    needsOnly: { likes: false, can_do: false, needs: true, dislikes: false, challenging: false },
    likesCanDo: { likes: true, can_do: true, needs: false, dislikes: false, challenging: false },
    likesNeeds: { likes: true, can_do: false, needs: true, dislikes: false, challenging: false },
    canDoNeeds: { likes: false, can_do: true, needs: true, dislikes: false, challenging: false },
    all: { likes: true, can_do: true, needs: true, dislikes: false, challenging: false },
    dislikes: { likes: false, can_do: false, needs: false, dislikes: true, challenging: false },
    challenging: { likes: false, can_do: false, needs: false, dislikes: false, challenging: true },
};

/**
 * タグからtagテキストを取得するヘルパー
 * 後方互換性: string型のタグとobject型({tag, domain})の両方に対応
 */
const getTagText = (item) => (typeof item === 'string' ? item : item.tag);
const getTagDomain = (item) => (typeof item === 'string' ? 'other' : (item.domain || 'other'));

/**
 * マトリクス表示コンポーネント
 * 「📚 勉強」「🌈 その他」「📊 すべて」のフィルター切り替え機能付き
 */
export default function MatrixView({ child, records = [], isDemoMode = false, onRecordsUpdated }) {
    const [domainFilter, setDomainFilter] = useState('all'); // 'all', 'study', 'other'
    const [activeCategory, setActiveCategory] = useState(null); // 'likes' | 'canDo' | 'needs' | null
    const [isUpdating, setIsUpdating] = useState(false);

    // 選択中の児童の記録を集計（3円ベン図用）
    const vennData = useMemo(() => {
        if (!child) return null;
        const childRecords = records.filter((r) => r.childId === child.id);

        if (childRecords.length === 0) return { cells: null, recordCount: 0 };

        const tagCount = {};
        const addTag = (tagItem, category) => {
            const tag = getTagText(tagItem).trim();
            const domain = getTagDomain(tagItem);
            if (!tag) return;

            // ドメインフィルター適用
            if (domainFilter !== 'all' && domain !== domainFilter) return;

            if (!tagCount[tag]) tagCount[tag] = { tag, categories: {}, count: 0, domain };
            tagCount[tag].categories[category] = (tagCount[tag].categories[category] || 0) + 1;
            tagCount[tag].count += 1;
        };

        childRecords.forEach((rec) => {
            if (!rec.analysis) return;
            (rec.analysis.can_do || []).forEach((t) => addTag(t, 'can_do'));
            (rec.analysis.likes || []).forEach((t) => addTag(t, 'likes'));
            (rec.analysis.dislikes || []).forEach((t) => addTag(t, 'dislikes'));
            (rec.analysis.challenging || []).forEach((t) => addTag(t, 'challenging'));

            // NOTE: 現在「ニーズ」はAIから直接抽出していないため、空のデータとして扱うよう指示あり
            // もし将来追加された場合はここに追加処理を書く
            // (rec.analysis.needs || []).forEach((t) => addTag(t, 'needs'));
        });

        const canDoSet = new Set();
        const likesSet = new Set();
        const needsSet = new Set(); // 今は空
        const dislikesSet = new Set();
        const challengingSet = new Set();

        Object.values(tagCount).forEach(({ tag, categories }) => {
            if (categories.can_do) canDoSet.add(tag);
            if (categories.likes) likesSet.add(tag);
            if (categories.needs) needsSet.add(tag);
            if (categories.dislikes) dislikesSet.add(tag);
            if (categories.challenging) challengingSet.add(tag);
        });

        // 9つの領域を定義
        const regions = {
            likesOnly: [],
            canDoOnly: [],
            needsOnly: [],
            likesCanDo: [],
            likesNeeds: [],
            canDoNeeds: [],
            all: [],
            dislikes: [],
            challenging: []
        };

        // タグの属するセットを判定して振り分け
        Object.keys(tagCount).forEach(t => {
            const l = likesSet.has(t);
            const c = canDoSet.has(t);
            const n = needsSet.has(t);
            const d = dislikesSet.has(t);
            const ch = challengingSet.has(t);
            const item = { tag: t, count: tagCount[t].count };

            if (d) regions.dislikes.push(item);
            else if (ch) regions.challenging.push(item);
            else if (l && c && n) regions.all.push(item);
            else if (l && c && !n) regions.likesCanDo.push(item);
            else if (l && !c && n) regions.likesNeeds.push(item);
            else if (!l && c && n) regions.canDoNeeds.push(item);
            else if (l && !c && !n) regions.likesOnly.push(item);
            else if (!l && c && !n) regions.canDoOnly.push(item);
            else if (!l && !c && n) regions.needsOnly.push(item);
        });

        // それぞれカウント順にソート
        Object.keys(regions).forEach(k => {
            regions[k].sort((a, b) => b.count - a.count);
        });

        // ポップアップ表示用：カテゴリ全体でのタグ一覧
        const categoryItems = {
            likes: Object.values(tagCount).filter(t => likesSet.has(t.tag)).sort((a, b) => b.count - a.count),
            canDo: Object.values(tagCount).filter(t => canDoSet.has(t.tag)).sort((a, b) => b.count - a.count),
            needs: Object.values(tagCount).filter(t => needsSet.has(t.tag)).sort((a, b) => b.count - a.count),
            dislikes: Object.values(tagCount).filter(t => dislikesSet.has(t.tag)).sort((a, b) => b.count - a.count),
            challenging: Object.values(tagCount).filter(t => challengingSet.has(t.tag)).sort((a, b) => b.count - a.count),
        };

        return { regions, categoryItems, recordCount: childRecords.length };
    }, [child, records, domainFilter]);

    if (!child) {
        return (
            <div className={styles.container}>
                <div className={styles.noChildren}>
                    <p>児童データが指定されていません</p>
                </div>
            </div>
        );
    }

    const filters = [
        { id: 'all', label: '📊 すべて' },
        { id: 'study', label: '📚 勉強' },
        { id: 'other', label: '🌈 その他' },
    ];

    // DnD用のハンドラ
    const handleDragStart = (e, tagName) => {
        e.dataTransfer.setData('text/plain', tagName);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDropTag = async (e, targetRegionId) => {
        e.preventDefault();
        const tagName = e.dataTransfer.getData('text/plain');
        if (!tagName) return;

        if (isDemoMode) {
            alert("デモモードではタグの更新は保存されません。");
            return;
        }

        const targetCategories = REGION_CATEGORIES[targetRegionId];
        if (!targetCategories) return;

        const confirmMessage = `タグ「${tagName}」の属性を移動してよろしいですか？\n※ 過去の日報データもすべて更新されます。`;
        if (!window.confirm(confirmMessage)) return;

        setIsUpdating(true);
        try {
            // 対象のタグが含まれている記録をすべて検索
            const recordsToUpdate = records.filter(rec => {
                if (!rec.analysis) return false;
                const a = rec.analysis;
                return (a.likes || []).includes(tagName) ||
                    (a.can_do || []).includes(tagName) ||
                    (a.needs || []).includes(tagName) ||
                    (a.dislikes || []).includes(tagName) ||
                    (a.challenging || []).includes(tagName);
            });

            // 一括で更新用のPromiseを生成
            const promises = recordsToUpdate.map(rec => {
                const a = rec.analysis;
                // 一旦すべてのカテゴリから削除
                const newLikes = (a.likes || []).filter(t => t !== tagName);
                const newCanDo = (a.can_do || []).filter(t => t !== tagName);
                const newNeeds = (a.needs || []).filter(t => t !== tagName);
                const newDislikes = (a.dislikes || []).filter(t => t !== tagName);
                const newChallenging = (a.challenging || []).filter(t => t !== tagName);

                // ターゲット先のカテゴリにのみ追加
                if (targetCategories.likes) newLikes.push(tagName);
                if (targetCategories.can_do) newCanDo.push(tagName);
                if (targetCategories.needs) newNeeds.push(tagName);
                if (targetCategories.dislikes) newDislikes.push(tagName);
                if (targetCategories.challenging) newChallenging.push(tagName);

                return updateRecord(rec.id, {
                    analysis: {
                        ...a,
                        likes: newLikes,
                        can_do: newCanDo,
                        needs: newNeeds,
                        dislikes: newDislikes,
                        challenging: newChallenging
                    }
                });
            });

            await Promise.all(promises);

            if (onRecordsUpdated) {
                onRecordsUpdated(); // 親で再取得をトリガー
            }
        } catch (error) {
            console.error("タグのDnD更新エラー", error);
            alert("タグの更新中にエラーが発生しました。");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    // タグの編集（名称変更）ハンドラ
    const handleEditTag = async (oldTagName) => {
        if (isDemoMode) {
            alert("デモモードではタグの更新は保存されません。");
            return;
        }

        const newTagName = window.prompt(`タグ「${oldTagName}」の新しい名前を入力してください:\n※このタグを持つ全ての日報データが更新されます`, oldTagName);
        if (!newTagName || newTagName.trim() === '' || newTagName === oldTagName) {
            return; // キャンセル、または変更なし
        }

        const trimmedNewName = newTagName.trim();

        setIsUpdating(true);
        try {
            // 対象のタグが含まれている記録をすべて検索
            const recordsToUpdate = records.filter(rec => {
                if (!rec.analysis) return false;
                const a = rec.analysis;
                return (a.likes || []).includes(oldTagName) ||
                    (a.can_do || []).includes(oldTagName) ||
                    (a.needs || []).includes(oldTagName) ||
                    (a.dislikes || []).includes(oldTagName) ||
                    (a.challenging || []).includes(oldTagName);
            });

            // 一括で更新用のPromiseを生成
            const promises = recordsToUpdate.map(rec => {
                const a = rec.analysis;
                // 古い名前を新しい名前に置換
                const replaceTag = (arr) => {
                    if (!arr) return [];
                    return arr.map(t => t === oldTagName ? trimmedNewName : t);
                };

                return updateRecord(rec.id, {
                    analysis: {
                        ...a,
                        likes: replaceTag(a.likes),
                        can_do: replaceTag(a.can_do),
                        needs: replaceTag(a.needs),
                        dislikes: replaceTag(a.dislikes),
                        challenging: replaceTag(a.challenging)
                    }
                });
            });

            await Promise.all(promises);

            if (onRecordsUpdated) {
                onRecordsUpdated();
            }
        } catch (error) {
            console.error("タグの編集エラー", error);
            alert("タグの編集中にエラーが発生しました。");
        } finally {
            setIsUpdating(false);
        }
    };

    // タグの統合ハンドラ
    const handleMergeTag = async (sourceTagName) => {
        if (isDemoMode) {
            alert("デモモードではタグの更新は保存されません。");
            return;
        }

        // 統合先の候補となる他のすべてのタグを取得（自分自身を除く）
        const allOtherTags = Object.keys(vennData?.regions || {}).flatMap(key => vennData.regions[key].map(item => item.tag));
        const uniqueOtherTags = [...new Set(allOtherTags)].filter(t => t !== sourceTagName);

        if (uniqueOtherTags.length === 0) {
            alert("統合できる他のタグがありません。");
            return;
        }

        const targetTagName = window.prompt(`タグ「${sourceTagName}」をどのタグに統合しますか？\n統合先のタグ名を正確に入力してください。\n※このタグを持つ全ての日報データが統合先タグに書き換わります。\n\n【存在するタグ（一部）】\n${uniqueOtherTags.slice(0, 10).join(', ')}...`);

        if (!targetTagName || targetTagName.trim() === '') {
            return; // キャンセル
        }

        const trimmedTargetName = targetTagName.trim();

        const confirmMessage = `本当にタグ「${sourceTagName}」を「${trimmedTargetName}」へ統合しますか？\n（この操作は元に戻せません）`;
        if (!window.confirm(confirmMessage)) return;

        setIsUpdating(true);
        try {
            // 対象のタグが含まれている記録をすべて検索
            const recordsToUpdate = records.filter(rec => {
                if (!rec.analysis) return false;
                const a = rec.analysis;
                return (a.likes || []).includes(sourceTagName) ||
                    (a.can_do || []).includes(sourceTagName) ||
                    (a.needs || []).includes(sourceTagName) ||
                    (a.dislikes || []).includes(sourceTagName) ||
                    (a.challenging || []).includes(sourceTagName);
            });

            // 一括で更新用のPromiseを生成
            const promises = recordsToUpdate.map(rec => {
                const a = rec.analysis;
                // 古いタグを削除し、新しいタグがない場合のみ追加する（重複防止）
                const mergeTagArr = (arr) => {
                    if (!arr) return [];
                    const hasSource = arr.includes(sourceTagName);
                    if (!hasSource) return arr;

                    const filtered = arr.filter(t => t !== sourceTagName);
                    if (!filtered.includes(trimmedTargetName)) {
                        filtered.push(trimmedTargetName);
                    }
                    return filtered;
                };

                return updateRecord(rec.id, {
                    analysis: {
                        ...a,
                        likes: mergeTagArr(a.likes),
                        can_do: mergeTagArr(a.can_do),
                        needs: mergeTagArr(a.needs),
                        dislikes: mergeTagArr(a.dislikes),
                        challenging: mergeTagArr(a.challenging)
                    }
                });
            });

            await Promise.all(promises);

            if (onRecordsUpdated) {
                onRecordsUpdated();
            }
        } catch (error) {
            console.error("タグの統合エラー", error);
            alert("タグの統合中にエラーが発生しました。");
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.pageHeader}>
                <div>
                    <h2 className={styles.title}>📊 マトリクス（好き・できる・ニーズ）</h2>
                    <p className={styles.description}>
                        記録タグの集計結果
                        {isDemoMode && <span className={styles.demoBadge}>　🎭 デモ</span>}
                    </p>
                    <p className={styles.hintText}>
                        <small>💡 点（タグ）をドラッグして他の領域に移動すると、一括でカテゴリを変更できます</small>
                    </p>
                </div>
            </div>

            {isUpdating && (
                <div className={styles.updatingOverlay}>
                    <span>更新中...</span>
                </div>
            )}

            <div className={styles.content}>
                {/* ── フィルタータブ ── */}
                <div className={styles.filterTabs}>
                    {filters.map((f) => (
                        <button
                            key={f.id}
                            className={`${styles.filterTab} ${domainFilter === f.id ? styles.filterTabActive : ''} `}
                            onClick={() => setDomainFilter(f.id)}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                {/* ── ベン図セクション ── */}
                <section className={styles.matrixSection}>
                    <h3 className={styles.sectionTitle}>
                        🗂️ ベン図（好き・できる・ニーズ）
                        {domainFilter !== 'all' && (
                            <span className={styles.filterBadge}>
                                {domainFilter === 'study' ? '📚 勉強のみ' : '🌈 その他のみ'}
                            </span>
                        )}
                        {vennData && (
                            <span className={styles.recordCount}>{vennData.recordCount}件の記録</span>
                        )}
                    </h3>

                    {!vennData || vennData.recordCount === 0 ? (
                        <div className={styles.noRecords}>
                            <p>📝 この児童の記録がまだありません</p>
                            <p className={styles.noRecordsHint}>「記録する」タブから記録を追加してください</p>
                        </div>
                    ) : (
                        <div className={styles.vennWrapper}>
                            <div className={styles.vennContainer}>
                                {/* サークル展開アニメーションの起点制御用 */}
                                <div className={`${styles.vennAnimatedBase} ${activeCategory ? styles['active-' + activeCategory] : ''} `}></div>

                                {/* 独立した2つの円（上部） */}
                                <div className={`${styles.vennCircle} ${styles.circleDislikes} `}></div>
                                <div className={`${styles.vennCircle} ${styles.circleChallenging} `}></div>

                                {/* 3つの円 */}
                                <div className={`${styles.vennCircle} ${styles.circleLikes} `}></div>
                                <div className={`${styles.vennCircle} ${styles.circleCanDo} `}></div>
                                <div className={`${styles.vennCircle} ${styles.circleNeeds} `}></div>

                                {/* 円のタイトル（ラベル） */}
                                <span className={`${styles.circleLabel} ${styles.labelDislikes} ${styles.clickable} `} onClick={() => setActiveCategory('dislikes')}>嫌い👆</span>
                                <span className={`${styles.circleLabel} ${styles.labelChallenging} ${styles.clickable} `} onClick={() => setActiveCategory('challenging')}>できない👆</span>
                                <span className={`${styles.circleLabel} ${styles.labelLikes} ${styles.clickable} `} onClick={() => setActiveCategory('likes')}>好き👆</span>
                                <span className={`${styles.circleLabel} ${styles.labelCanDo} ${styles.clickable} `} onClick={() => setActiveCategory('canDo')}>できる👆</span>
                                <span className={`${styles.circleLabel} ${styles.labelNeeds} ${styles.clickable} `} onClick={() => setActiveCategory('needs')}>ニーズ👆</span>

                                {/* 各領域のタグリスト表示 */}
                                <VennRegionItem items={vennData.regions.dislikes} regionClass={styles.regionDislikes} regionId="dislikes" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />
                                <VennRegionItem items={vennData.regions.challenging} regionClass={styles.regionChallenging} regionId="challenging" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />

                                <VennRegionItem items={vennData.regions.likesOnly} regionClass={styles.regionLikesOnly} regionId="likesOnly" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />
                                <VennRegionItem items={vennData.regions.canDoOnly} regionClass={styles.regionCanDoOnly} regionId="canDoOnly" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />
                                <VennRegionItem items={vennData.regions.needsOnly} regionClass={styles.regionNeedsOnly} regionId="needsOnly" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />

                                <VennRegionItem items={vennData.regions.likesCanDo} regionClass={styles.regionLikesCanDo} regionId="likesCanDo" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />
                                <VennRegionItem items={vennData.regions.likesNeeds} regionClass={styles.regionLikesNeeds} regionId="likesNeeds" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />
                                <VennRegionItem items={vennData.regions.canDoNeeds} regionClass={styles.regionCanDoNeeds} regionId="canDoNeeds" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />

                                <VennRegionItem items={vennData.regions.all} regionClass={styles.regionAll} regionId="all" onDragStart={handleDragStart} onDragOver={handleDragOver} onDropTag={handleDropTag} />
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* ── 拡大ポップアップ（クリック時） ── */}
            {activeCategory && (
                <div className={styles.modalOverlay} onClick={() => setActiveCategory(null)}>
                    <div
                        className={`${styles.expandedView} ${styles['bg' + activeCategory]} `}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button className={styles.closeButton} onClick={() => setActiveCategory(null)}>
                            ✕
                        </button>
                        <h3 className={styles.expandedTitle}>
                            {activeCategory === 'likes' && '❤️ 好き なこと (タグ)'}
                            {activeCategory === 'canDo' && '✨ できる こと (タグ)'}
                            {activeCategory === 'needs' && '👨‍👩‍👧 ニーズ (タグ)'}
                            {activeCategory === 'dislikes' && '💔 嫌い なこと (タグ)'}
                            {activeCategory === 'challenging' && '💦 できない・難しい こと (タグ)'}
                        </h3>
                        {vennData.categoryItems[activeCategory].length === 0 ? (
                            <div className={styles.emptyList}>この項目の記録はまだありません</div>
                        ) : (
                            <ul className={styles.expandedList}>
                                {vennData.categoryItems[activeCategory].map((item) => (
                                    <li key={item.tag} className={styles.expandedListItem}>
                                        <div className={styles.expandedTagInfo}>
                                            <span className={styles.expandedTagText}>{item.tag}</span>
                                            <span className={styles.expandedTagCount}>{item.count}件</span>
                                        </div>
                                        <div className={styles.expandedTagActions}>
                                            <button
                                                className={styles.actionBtn}
                                                onClick={() => handleEditTag(item.tag)}
                                                title="タグの名称を一括で変更します"
                                            >
                                                ✏️ 編集
                                            </button>
                                            <button
                                                className={styles.actionBtn}
                                                onClick={() => handleMergeTag(item.tag)}
                                                title="このタグを別の既存タグに統合します"
                                            >
                                                🔗 統合
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// ベン図の各領域にドット（点）をレンダリングするサブコンポーネント
// 指定された領域（regionClass）の中でランダムにドットを散りばめる
function VennRegionItem({ items, regionClass, regionId, onDragStart, onDragOver, onDropTag }) {
    if (!items || items.length === 0) {
        // アイテムが無くてもドロップ可能にするため、空のコンテナを返す
        return (
            <div
                className={`${styles.vennRegion} ${regionClass} ${styles.droppable} `}
                onDragOver={onDragOver}
                onDrop={(e) => onDropTag(e, regionId)}
            />
        );
    }

    // 各ドットを自然に散らすためのランダムシード生成（初回レンダリング時のみ計算）
    const dotsWithPositions = useMemo(() => {
        return items.map((item, index) => {
            // 中心から適度にバラけさせる簡易的な配置アルゴリズム
            // 領域の中心（50%, 50%）を基準に、角度と距離で散らす
            const angle = (index * 137.5) * (Math.PI / 180); // 黄金角で分散
            const radius = Math.min(45, 10 + Math.sqrt(index) * 8); // 項目が増えるほど外側に広がる（最大45%まで）

            const x = 50 + radius * Math.cos(angle);
            const y = 50 + radius * Math.sin(angle);

            return {
                ...item,
                posStyle: { left: `${x}% `, top: `${y}% `, zIndex: 20 + index } // zIndexは少しずらす
            };
        });
    }, [items]);

    return (
        <div
            className={`${styles.vennRegion} ${regionClass} `}
            onDragOver={onDragOver}
            onDrop={(e) => onDropTag(e, regionId)}
        >
            {dotsWithPositions.map((dot, i) => (
                <div
                    key={i}
                    className={styles.dotContainer}
                    style={dot.posStyle}
                    draggable={true}
                    onDragStart={(e) => onDragStart(e, dot.tag)}
                >
                    <div className={styles.dot} />

                    {/* ツールチップ（ホバー時に表示） */}
                    <div className={styles.tooltip}>
                        <span className={styles.tooltipTag}>{dot.tag}</span>
                        {dot.count > 1 && <span className={styles.tooltipCount}>{dot.count}件</span>}
                    </div>
                </div>
            ))}
        </div>
    );
}

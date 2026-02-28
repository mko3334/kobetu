import { useState, useEffect, useCallback, useMemo } from 'react';
import RecordForm from './components/RecordForm';
import RecordList from './components/RecordList';
import ChildrenList from './components/ChildrenList';
import MatrixView from './components/MatrixView';
import ChildProfile from './components/ChildProfile';
import GrowthTimeline from './components/GrowthTimeline';
import GoalSetting from './components/GoalSetting';
import MonthlyReport from './components/MonthlyReport';
import PrintRecord from './components/PrintRecord';
import PrintGallery from './components/PrintGallery';
import { getRecords } from './services/recordsService';
import { getChildren, getChildProfile, saveChildProfile } from './services/childrenService';
import { getGoals, addGoal, updateGoal, deleteGoal } from './services/goalsService';
import { getPrints } from './services/printsService';
import { isFirebaseConfigured } from './lib/firebase';
import { DEMO_CHILDREN, DEMO_RECORDS, DEMO_GOALS } from './constants/demoData';
import './App.css';

// デモ用プロフィールデータ（App.jsxで管理）
const DEMO_PROFILES = {
  'demo-child-1': {
    parentNeeds: '手先の器用さを伸ばしてほしい。友達と仲良く遊べるようになってほしい。',
    goals: '積み木やブロックで複雑な形を作れるようになる。お絵かきを楽しめるようになる。',
    challenges: '虫への恐怖心が強い。お絵かきへの苦手意識がある。',
  },
};

export default function App() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const [allRecords, setAllRecords] = useState([]);
  const [allChildren, setAllChildren] = useState([]);
  const [allGoals, setAllGoals] = useState([]);
  const [allPrints, setAllPrints] = useState([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [isLoadingPrints, setIsLoadingPrints] = useState(false);
  const [activeTab, setActiveTab] = useState('activities');
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [showPrintForm, setShowPrintForm] = useState(false);

  // 現在表示対象の児童（1人固定モード）
  const [targetChildProfile, setTargetChildProfile] = useState(null);

  // 1. データ読み込み
  const loadRecords = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    setIsLoadingRecords(true);
    try {
      const data = await getRecords();
      setAllRecords(data);
    } catch (err) {
      console.error('記録の読み込みエラー:', err);
    } finally {
      setIsLoadingRecords(false);
    }
  }, []);

  const loadChildren = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    try {
      const data = await getChildren();
      setAllChildren(data);
    } catch (err) {
      console.error('児童情報の読み込みエラー:', err);
    }
  }, []);

  const loadGoals = useCallback(async (childId) => {
    if (!isFirebaseConfigured || !childId) return;
    try {
      const data = await getGoals(childId);
      setAllGoals(data);
    } catch (err) {
      console.error('目標の読み込みエラー:', err);
    }
  }, []);

  const loadPrints = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    setIsLoadingPrints(true);
    try {
      const data = await getPrints();
      setAllPrints(data);
    } catch (err) {
      console.error('プリントの読み込みエラー:', err);
    } finally {
      setIsLoadingPrints(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
    loadChildren();
    loadPrints();
  }, [loadRecords, loadChildren, loadPrints]);

  // 2. ターゲット児童の決定（レンダリング時に即時計算）
  const targetChild = useMemo(() => {
    // URLパラメーターからchildIdを取得
    const params = new URLSearchParams(window.location.search);
    const queryChildId = params.get('childId');

    if (isDemoMode) {
      if (queryChildId) {
        const found = DEMO_CHILDREN.find(c => c.id === queryChildId);
        if (found) return found;
      }
      return DEMO_CHILDREN[0]; // デモ時はデフォルトで1人目
    }

    if (allChildren.length > 0) {
      if (queryChildId) {
        const found = allChildren.find(c => c.id === queryChildId);
        if (found) return found;
      }
      return allChildren[0]; // クエリがない、または見つからない場合は先頭を表示
    }
    return null;
  }, [isDemoMode, allChildren]);

  // 3. プロフィール・目標読み込み
  const isEmbedded = !!params.get('childId');

  useEffect(() => {
    if (!targetChild) {
      setTargetChildProfile(null);
      setAllGoals([]);
      return;
    }

    if (isDemoMode) {
      setTargetChildProfile(DEMO_PROFILES[targetChild.id] || null);
      setAllGoals(DEMO_GOALS);
    } else {
      getChildProfile(targetChild.id).then(setTargetChildProfile).catch(console.error);
      loadGoals(targetChild.id);
    }
  }, [targetChild, isDemoMode, loadGoals]);

  // プロフィール保存
  const handleSaveProfile = async (childId, profileData) => {
    if (isDemoMode) return;
    await saveChildProfile(childId, profileData);
    const updated = await getChildProfile(childId);
    setTargetChildProfile(updated);
  };

  // 習得状況の更新
  const handleUpdateMastery = async (masteryData) => {
    if (isDemoMode || !targetChild) return;
    await saveChildProfile(targetChild.id, { mastery: masteryData });
    const updated = await getChildProfile(targetChild.id);
    setTargetChildProfile(updated);
  };

  // 目標操作
  const handleAddGoal = async (goalData) => {
    if (isDemoMode) return;
    await addGoal(goalData);
    if (targetChild) loadGoals(targetChild.id);
  };

  const handleToggleGoal = async (goalId, completed) => {
    if (isDemoMode) return;
    await updateGoal(goalId, {
      completed,
      completedAt: completed ? new Date() : null,
    });
    if (targetChild) loadGoals(targetChild.id);
  };

  const handleDeleteGoal = async (goalId) => {
    if (isDemoMode) return;
    await deleteGoal(goalId);
    if (targetChild) loadGoals(targetChild.id);
  };

  // デモモード切り替え
  const handleDemoToggle = () => {
    const next = !isDemoMode;
    setIsDemoMode(next);
    if (next) {
      setAllRecords(DEMO_RECORDS);
      setAllChildren(DEMO_CHILDREN);
      setAllGoals(DEMO_GOALS);
      setAllPrints([
        {
          id: 'demo-print-1',
          childId: 'demo-child-1',
          childName: 'たろう',
          title: 'さんすうドリル P.5',
          imageData: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#60a5fa"/></linearGradient></defs><rect fill="#f0f9ff" width="400" height="300" rx="12"/><rect x="30" y="30" width="340" height="240" fill="white" stroke="#bfdbfe" stroke-width="2" rx="8"/><rect x="30" y="30" width="340" height="50" fill="url(#g1)" rx="8"/><rect x="30" y="72" width="340" height="8" fill="white"/><text x="200" y="62" font-size="20" fill="white" text-anchor="middle" font-family="sans-serif" font-weight="bold">Math Drill</text><text x="60" y="110" font-size="15" fill="#1e293b" font-family="sans-serif">1) 3 + 2 = 5</text><circle cx="330" cy="104" r="10" fill="#22c55e"/><text x="60" y="140" font-size="15" fill="#1e293b" font-family="sans-serif">2) 7 - 4 = 3</text><circle cx="330" cy="134" r="10" fill="#22c55e"/><text x="60" y="170" font-size="15" fill="#1e293b" font-family="sans-serif">3) 6 + 1 = 7</text><circle cx="330" cy="164" r="10" fill="#22c55e"/><text x="60" y="200" font-size="15" fill="#1e293b" font-family="sans-serif">4) 9 - 5 = 4</text><circle cx="330" cy="194" r="10" fill="#22c55e"/><text x="60" y="230" font-size="15" fill="#1e293b" font-family="sans-serif">5) 4 + 4 = 8</text><circle cx="330" cy="224" r="10" fill="#22c55e"/><text x="300" y="260" font-size="16" fill="#22c55e" font-weight="bold" font-family="sans-serif">100!</text></svg>'),
          tags: ['math'],
          customTags: [],
          memo: '全問正解！よくできました',
          date: '2026-02-20',
          createdAt: new Date('2026-02-20T10:00:00'),
        },
        {
          id: 'demo-print-2',
          childId: 'demo-child-1',
          childName: 'たろう',
          title: 'ひらがなれんしゅう',
          imageData: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ef4444"/><stop offset="100%" stop-color="#f87171"/></linearGradient></defs><rect fill="#fef2f2" width="400" height="300" rx="12"/><rect x="30" y="30" width="340" height="240" fill="white" stroke="#fecaca" stroke-width="2" rx="8"/><rect x="30" y="30" width="340" height="50" fill="url(#g2)" rx="8"/><text x="200" y="62" font-size="20" fill="white" text-anchor="middle" font-family="sans-serif" font-weight="bold">Hiragana Practice</text><line x1="100" y1="100" x2="100" y2="200" stroke="#e5e7eb" stroke-width="1" stroke-dasharray="4"/><line x1="200" y1="100" x2="200" y2="200" stroke="#e5e7eb" stroke-width="1" stroke-dasharray="4"/><line x1="300" y1="100" x2="300" y2="200" stroke="#e5e7eb" stroke-width="1" stroke-dasharray="4"/><circle cx="100" cy="140" r="30" fill="#fef2f2" stroke="#ef4444" stroke-width="2"/><circle cx="200" cy="140" r="30" fill="#fef2f2" stroke="#ef4444" stroke-width="2"/><circle cx="300" cy="140" r="30" fill="#fef2f2" stroke="#ef4444" stroke-width="2"/><text x="100" y="148" font-size="28" fill="#ef4444" text-anchor="middle" font-family="sans-serif">A</text><text x="200" y="148" font-size="28" fill="#ef4444" text-anchor="middle" font-family="sans-serif">I</text><text x="300" y="148" font-size="28" fill="#ef4444" text-anchor="middle" font-family="sans-serif">U</text><line x1="60" y1="210" x2="340" y2="210" stroke="#fecaca" stroke-width="1"/><line x1="60" y1="230" x2="340" y2="230" stroke="#fecaca" stroke-width="1"/><line x1="60" y1="250" x2="340" y2="250" stroke="#fecaca" stroke-width="1"/></svg>'),
          tags: ['japanese'],
          customTags: ['ひらがな'],
          memo: '「あ」から「え」まで上手に書けるようになりました',
          date: '2026-02-19',
          createdAt: new Date('2026-02-19T10:00:00'),
        },
        {
          id: 'demo-print-3',
          childId: 'demo-child-1',
          childName: 'たろう',
          title: 'おえかき - おはな',
          imageData: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect fill="#fffbeb" width="400" height="300" rx="12"/><rect x="30" y="30" width="340" height="240" fill="white" stroke="#fde68a" stroke-width="2" rx="8"/><circle cx="200" cy="130" r="18" fill="#fbbf24"/><circle cx="200" cy="100" r="14" fill="#f87171"/><circle cx="224" cy="114" r="14" fill="#fb923c"/><circle cx="218" cy="146" r="14" fill="#a78bfa"/><circle cx="182" cy="146" r="14" fill="#60a5fa"/><circle cx="176" cy="114" r="14" fill="#34d399"/><line x1="200" y1="148" x2="200" y2="220" stroke="#22c55e" stroke-width="4"/><ellipse cx="186" cy="206" rx="18" ry="7" fill="#22c55e" opacity="0.6"/><ellipse cx="214" cy="214" rx="16" ry="6" fill="#22c55e" opacity="0.6"/><circle cx="80" cy="200" r="8" fill="#fbbf24" opacity="0.3"/><circle cx="320" cy="180" r="6" fill="#f87171" opacity="0.3"/><circle cx="300" cy="220" r="10" fill="#60a5fa" opacity="0.2"/><text x="200" y="260" font-size="14" fill="#ec4899" text-anchor="middle" font-family="sans-serif" font-weight="bold">Art Work</text></svg>'),
          tags: ['art'],
          customTags: ['おえかき'],
          memo: 'きれいなお花が描けました！色使いが上手です',
          date: '2026-02-18',
          createdAt: new Date('2026-02-18T10:00:00'),
        },
      ]);
    } else {
      setAllRecords([]);
      setAllChildren([]);
      setAllGoals([]);
      setAllPrints([]);
      loadRecords();
      loadChildren();
      loadPrints();
    }
  };

  // コールバック
  const handleRecordSaved = () => {
    if (!isDemoMode) loadRecords();
    setActiveTab('activities');
  };

  const handleChildAdded = () => {
    if (!isDemoMode) loadChildren();
  };

  const handlePrintSaved = () => {
    if (!isDemoMode) loadPrints();
    setShowPrintForm(false);
    setActiveTab('activities');
  };

  const handlePrintDeleted = () => {
    if (!isDemoMode) loadPrints();
  };

  // 表示用データ作成（ターゲット児童のみに絞る）
  const displayChildren = useMemo(() => {
    return targetChild ? [targetChild] : [];
  }, [targetChild]);

  const displayRecords = useMemo(() => {
    if (!targetChild) return [];
    return allRecords.filter(r => r.childId === targetChild.id);
  }, [targetChild, allRecords]);

  const displayPrints = useMemo(() => {
    if (!targetChild) return [];
    return allPrints.filter(p => p.childId === targetChild.id);
  }, [targetChild, allPrints]);

  const tabs = [
    { id: 'activities', icon: '📝', label: '活動', badge: displayRecords.length + displayPrints.length },
    { id: 'timeline', icon: '🚀', label: '成長ボード' },
    { id: 'report', icon: '📊', label: '支援計画・分析' },
  ];

  return (
    <div className={`app ${isEmbedded ? 'app--embedded' : ''}`}>
      {/* 児童プロフィール（常時表示エリア） */}
      {targetChild && (
        <div className="global-profile-area">
          <ChildProfile
            child={targetChild}
            profile={targetChildProfile}
            records={allRecords}
            onSave={handleSaveProfile}
            isDemoMode={isDemoMode}
          />
        </div>
      )}

      {/* ヘッダー - 埋め込み時は非表示 */}
      {!isEmbedded && (
        <header className="app-header">
          <div className="header-content">
            <div className="header-logo">
              <span className="logo-icon">🌱</span>
              <div>
                <h1 className="header-title">こどもの記録</h1>
                <p className="header-subtitle">AI自動タグ付けシステム</p>
              </div>
            </div>
            <div className="header-right">
              <button
                className={`demo-toggle ${isDemoMode ? 'demo-toggle--on' : ''}`}
                onClick={handleDemoToggle}
                title={isDemoMode ? 'デモモードをオフにする' : 'デモモードをオンにする'}
              >
                <span className="demo-toggle-icon">{isDemoMode ? '🎭' : '▶'}</span>
                <span className="demo-toggle-label">
                  {isDemoMode ? 'デモ中' : 'デモ'}
                </span>
                <span className={`demo-toggle-pill ${isDemoMode ? 'on' : 'off'}`} />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* デモモードバナー */}
      {isDemoMode && !isEmbedded && (
        <div className="demo-banner">
          <span className="demo-banner-icon">🎭</span>
          <div>
            <strong>デモモード</strong>
            <span className="demo-banner-text">
              サンプルデータで動作イメージを確認できます。実際のデータは保存されません。
            </span>
          </div>
          <button className="demo-banner-close" onClick={handleDemoToggle}>終了</button>
        </div>
      )}

      {/* Firebase未設定バナー */}
      {!isFirebaseConfigured && !isDemoMode && !isEmbedded && (
        <div className="setup-banner">
          <span className="setup-banner-icon">⚙️</span>
          <div>
            <strong>セットアップが必要です</strong>
            <span className="setup-banner-text">
              <code>.env.local</code> にFirebaseとGemini APIキーを設定してください。
            </span>
          </div>
          <button className="demo-start-button" onClick={handleDemoToggle}>
            🎭 デモで試す
          </button>
        </div>
      )}

      {/* タブナビゲーション */}
      <nav className="tab-nav">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
            {tab.badge > 0 && (
              <span className="tab-badge">{tab.badge}</span>
            )}
          </button>
        ))}
      </nav>

      {/* メインコンテンツ */}
      <main className="app-main">
        {/* タブコンテンツエリア */}
        <div className="tab-content">
          {activeTab === 'activities' && (
            <div className="combined-tab-content">
              {showPrintForm ? (
                <div className="print-form-container">
                  <div className="tab-header-actions">
                    <button
                      className="back-button"
                      onClick={() => setShowPrintForm(false)}
                    >
                      ← 戻る
                    </button>
                  </div>
                  <PrintRecord
                    children={displayChildren}
                    onPrintSaved={handlePrintSaved}
                    isDemoMode={isDemoMode}
                  />
                </div>
              ) : (
                <>
                  <RecordForm
                    children={displayChildren}
                    onRecordSaved={handleRecordSaved}
                    isDemoMode={isDemoMode}
                  />
                  <div className="tab-header-actions" style={{ marginTop: '20px' }}>
                    <h2 className="tab-section-title">活動の記録とプリント</h2>
                    <button
                      className="register-button"
                      onClick={() => setShowPrintForm(true)}
                    >
                      📸 記録用写真を撮る
                    </button>
                  </div>
                  <div className="activities-feed">
                    <RecordList
                      records={displayRecords}
                      isLoading={isLoadingRecords}
                      isDemoMode={isDemoMode}
                    />
                    <div style={{ marginTop: '40px' }}>
                      <h2 className="tab-section-title" style={{ marginBottom: '16px' }}>📸 登録済みプリント</h2>
                      <PrintGallery
                        prints={displayPrints}
                        isLoading={isLoadingPrints}
                        isDemoMode={isDemoMode}
                        onPrintDeleted={handlePrintDeleted}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
          {activeTab === 'timeline' && (
            <GrowthTimeline
              child={targetChild}
              records={allRecords}
              profile={targetChildProfile}
              onUpdateMastery={handleUpdateMastery}
              isDemoMode={isDemoMode}
            />
          )}
          {activeTab === 'report' && (
            <div className="combined-tab-content">
              <GoalSetting
                child={targetChild}
                goals={allGoals.filter(g => g.childId === targetChild?.id)}
                records={displayRecords}
                onAddGoal={handleAddGoal}
                onToggleGoal={handleToggleGoal}
                onDeleteGoal={handleDeleteGoal}
                isDemoMode={isDemoMode}
              />
              <MatrixView
                child={targetChild}
                records={displayRecords}
                isDemoMode={isDemoMode}
                onRecordsUpdated={loadRecords}
              />
              <MonthlyReport
                child={targetChild}
                records={allRecords}
                goals={allGoals}
                isDemoMode={isDemoMode}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

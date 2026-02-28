import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

/**
 * 補助関数: Base64形式の画像データをGemini用の形式に変換する
 */
function fileToGenerativePart(base64Data, mimeType) {
    // data:image/jpeg;base64,... のような形式からbase64部分のみを抽出
    const base64Content = base64Data.split(',')[1] || base64Data;
    return {
        inlineData: {
            data: base64Content,
            mimeType
        },
    };
}

/**
 * 日常記録テキストおよび画像（日報など）をAIで分析し、
 * 抽出されたテキストと4つのカテゴリー分類を返す
 */
export async function analyzeRecord(recordText = '', imageData = null) {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
あなたは保育士・保護者が記録した子どもの日常記録（日報など）を分析する専門家です。
以下の入力データ（テキスト、または画像化された日報、あるいはその両方）を読み取って、記載されている内容全体を4つのカテゴリーに分類し、さらに画像から読み取ったテキスト（全体）も返してください。

入力テキスト:
「${recordText || '(テキスト入力なし)'}」

${imageData ? '※アップロードされた画像（日報等）も併せて分析してください。' : ''}

以下のJSON形式で回答してください。各カテゴリーには、該当する内容をオブジェクトの配列で列挙してください。
各タグにはdomainフィールドを付与してください:
- "learning": 学習・知育（読み書き、計算、ひらがな、カタカナ、英語、数字、文字の練習など）
- "physical": 運動・身体（外遊び、走り回る、縄跳び、ダンス、バランス遊びなど）
- "life": 生活習慣・自立（食事、着替え、手洗い、トイレ、片付けなど）
- "social": 社会性・対人（友達との協力、挨拶、順番を待つ、思いやりなど）
- "art": 表現・創作（お絵かき、工作、歌、楽器、ブロック、粘土など）
- "other": 上記に当てはまらないもの

該当しない場合は空配列にしてください。

{
  "extracted_text": "画像から読み取った日報の全文（テキスト入力のみの場合は、テキスト入力の内容を整理して記載）",
  "can_do": [{"tag": "できるようになったこと1", "domain": "study"}, {"tag": "できるようになったこと2", "domain": "other"}],
  "likes": [{"tag": "好きなこと1", "domain": "other"}, {"tag": "好きなこと2", "domain": "study"}],
  "dislikes": [{"tag": "嫌いなこと1", "domain": "other"}],
  "challenging": [{"tag": "できないこと1", "domain": "study"}],
  "future_goals": ["次回〇〇しますね、等の内容から抽出した目標1", "今後〇〇していきますね、等の内容から抽出した目標2"],
  "summary": "記録全体の要約を1〜2文で"
}

カテゴリーの定義:
- can_do (✅ できた！): 新しくできるようになったこと、達成したこと
- likes (❤️ 好き): 興味を示したもの、喜んだこと、好きなもの
- dislikes (👎 嫌い・苦手): 避けたもの、嫌がったこと、苦手なもの
- challenging (❌ できない): チャレンジしたけどできなかったこと、できないこと、苦手なこと
- future_goals: 「次回〇〇しますね」「今後〇〇していきますね」など、今後の予定や目標として述べられていること（あれば抽出）

JSONのみを返してください。マークダウンのコードブロックは不要です。
`;

    const normalizeTags = (arr) =>
        (arr || []).map((item) =>
            typeof item === 'string'
                ? { tag: item, domain: 'other' }
                : { tag: item.tag || '', domain: item.domain || 'other' }
        );

    try {
        let result;
        if (imageData) {
            // MIMEタイプの推測（雑な判定ですが一般的な用途には足ります）
            const mimeType = imageData.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
            const imagePart = fileToGenerativePart(imageData, mimeType);
            result = await model.generateContent([prompt, imagePart]);
        } else {
            result = await model.generateContent(prompt);
        }

        const response = await result.response;
        const text = response.text();

        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('AIからの応答をJSONとして解析できませんでした');
        }

        const parsed = JSON.parse(jsonMatch[0]);
        return {
            extracted_text: parsed.extracted_text || recordText,
            can_do: normalizeTags(parsed.can_do),
            likes: normalizeTags(parsed.likes),
            dislikes: normalizeTags(parsed.dislikes),
            challenging: normalizeTags(parsed.challenging),
            future_goals: parsed.future_goals || [],
            summary: parsed.summary || '',
        };
    } catch (error) {
        console.error('AI分析エラー:', error);
        throw new Error('AI分析中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 児童の全記録からAIが「好き・嫌い × できる・難しい」の2×2マトリクスを生成する
 * @param {string} childName - 児童名
 * @param {Array} records - 記録の配列（各recordにanalysisフィールドを含む）
 * @returns {Promise<Object>} - マトリクスデータ
 */
export async function generateMatrix(childName, records) {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // 記録からタグを集約
    const allTags = { can_do: [], likes: [], dislikes: [], challenging: [] };
    records.forEach((record) => {
        if (record.analysis) {
            allTags.can_do.push(...(record.analysis.can_do || []));
            allTags.likes.push(...(record.analysis.likes || []));
            allTags.dislikes.push(...(record.analysis.dislikes || []));
            allTags.challenging.push(...(record.analysis.challenging || []));
        }
    });

    // 記録テキストも収集
    const recordTexts = records
        .map((r, i) => `記録${i + 1}（${r.date || '日付不明'}）: ${r.text}`)
        .join('\n');

    const prompt = `
あなたは保育の専門家です。${childName}さんの日常記録を分析して、
「好き・嫌い × できる・難しい」の2×2マトリクスを作成してください。

【収集済みタグ】
✅ できた: ${allTags.can_do.join('、') || 'なし'}
❤️ 好き: ${allTags.likes.join('、') || 'なし'}
👎 嫌い・苦手: ${allTags.dislikes.join('、') || 'なし'}
❌ できない: ${allTags.challenging.join('、') || 'なし'}

【記録テキスト】
${recordTexts || '記録なし'}

以下のJSON形式で回答してください。各セルには具体的な項目を3〜5個程度入れてください。

{
  "likes_can_do": ["好きでできること1", "好きでできること2"],
  "likes_challenging": ["好きだけどできないこと1", "好きだけどできないこと2"],
  "dislikes_can_do": ["嫌いだけどできること1", "嫌いだけどできること2"],
  "dislikes_challenging": ["嫌いでできないこと1", "嫌いでできないこと2"],
  "insight": "この子の特徴や支援のポイントを2〜3文で"
}

マトリクスの定義:
- likes_can_do (❤️✅): 好きでできること → 得意分野・強み
- likes_challenging (❤️❌): 好きだけどできないこと → 伸びしろ・挑戦領域
- dislikes_can_do (👎✅): 嫌いだけどできること → 克服済みだが苦手意識あり
- dislikes_challenging (👎❌): 嫌いでできないこと → 配慮が必要な領域

JSONのみを返してください。マークダウンのコードブロックは不要です。
`;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('AIからの応答をJSONとして解析できませんでした');
        }

        const parsed = JSON.parse(jsonMatch[0]);
        return {
            likes_can_do: parsed.likes_can_do || [],
            likes_challenging: parsed.likes_challenging || [],
            dislikes_can_do: parsed.dislikes_can_do || [],
            dislikes_challenging: parsed.dislikes_challenging || [],
            insight: parsed.insight || '',
            childName,
            recordCount: records.length,
        };
    } catch (error) {
        console.error('マトリクス生成エラー:', error);
        throw new Error('マトリクス生成中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 児童の全記録からAIが今後の「目標」や「取り組むべき課題」を提案する
 * @param {string} childName - 児童名
 * @param {Array} records - 記録の配列（各recordにanalysisフィールドを含む）
 * @returns {Promise<Array<string>>} - 提案された目標・課題のリスト（文字列の配列）
 */
export async function suggestGoals(childName, records) {
    if (!records || records.length === 0) {
        return ["記録がまだありません。日々の記録をつけることで、AIが目標を提案できるようになります。"];
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // 記録からタグを集約
    const allTags = { can_do: [], likes: [], dislikes: [], challenging: [] };
    records.forEach((record) => {
        if (record.analysis) {
            allTags.can_do.push(...(record.analysis.can_do || []));
            allTags.likes.push(...(record.analysis.likes || []));
            allTags.dislikes.push(...(record.analysis.dislikes || []));
            allTags.challenging.push(...(record.analysis.challenging || []));
        }
    });

    const prompt = `
あなたは保育・療育の専門家です。
${childName} さんの日々の記録から抽出された以下のタグデータを元に、今後（1ヶ月〜数ヶ月程度）の「目標」や「取り組むべき課題」としてふさわしい内容を 3〜5つ提案してください。

【現在の状況（抽出タグ）】
✅ できた: ${allTags.can_do.join('、') || '特になし'}
❤️ 好き: ${allTags.likes.join('、') || '特になし'}
👎 嫌い・苦手: ${allTags.dislikes.join('、') || '特になし'}
❌ できない: ${allTags.challenging.join('、') || '特になし'}

【提案のポイント】
- 「好きなこと」を活かして、「できないこと」や「苦手なこと」にどうアプローチするかが重要です。
- さらに「できたこと」を次のステップへどう伸ばすかも含めてください。
- 保護者や支援者がそのまま目標設定シートに書き込めるような、具体的で分かりやすい文面にしてください（箇条書きの1項目につき1〜2文程度）。

以下のJSON形式で、提案内容の文字列配列のみを返してください。

{
  "suggestions": [
    "提案1のテキスト...",
    "提案2のテキスト...",
    "提案3のテキスト..."
  ]
}

JSONのみを返してください。マークダウンのコードブロックは不要です。
`;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('AIからの応答をJSONとして解析できませんでした');
        }

        const parsed = JSON.parse(jsonMatch[0]);
        return parsed.suggestions || [];
    } catch (error) {
        console.error('目標提案エラー:', error);
        throw new Error('目標の提案中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 児童の強み（できたこと・好きなこと）から、将来活躍できそうな仕事や分野をAIがサジェストする
 * @param {string} childName - 児童名
 * @param {Array} records - 記録の配列
 * @returns {Promise<Object>} - サジェストデータ
 */
export async function suggestFutureCareers(childName, records) {
    if (!records || records.length === 0) return null;

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // 記録からタグを集約
    const strengths = { can_do: [], likes: [] };
    records.forEach((record) => {
        if (record.analysis) {
            strengths.can_do.push(...(record.analysis.can_do || []).map(t => getTagText(t)));
            strengths.likes.push(...(record.analysis.likes || []).map(t => getTagText(t)));
        }
    });

    const prompt = `
あなたは教育・キャリア設計の専門家です。
${childName} さんの日々の記録から抽出された以下の「できたこと」と「好きなこと」を元に、この子が将来、世の中でどのように活躍できそうか、どのような職業や分野が向いていそうかを3つほど提案してください。

【現在の強み】
✅ できた: ${[...new Set(strengths.can_do)].join('、')}
❤️ 好き: ${[...new Set(strengths.likes)].join('、')}

【回答のルール】
- 幼児・児童の現在の姿から、その根底にある「才能の種」を見抜いてください。
- 単なる職業名だけでなく、「なぜその分野が向いているか」という理由も添えてください。
- 保護者が読んで、子どもの未来にワクワクするような温かくポジティブな表現にしてください。
- 以下のJSON形式で回答してください。

{
  "future_insight": "全体の分析（この子の持つ独自の才能について）",
  "suggestions": [
    {
      "area": "活躍できそうな分野・職業名",
      "reason": "向いている理由と、今の活動との結びつき",
      "icon": "関連する絵文字1つ"
    }
  ]
}

JSONのみを返してください。
`;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('AI解析エラー');
        return JSON.parse(jsonMatch[0]);
    } catch (error) {
        console.error('キャリア分析エラー:', error);
        return null;
    }
}

function getTagText(item) {
    return typeof item === 'string' ? item : item.tag;
}

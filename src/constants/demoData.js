// デモ用サンプルデータ

export const DEMO_CHILDREN = [
    { id: 'demo-child-1', name: 'たろう', age: 4 },
    { id: 'demo-child-2', name: 'はなこ', age: 3 },
    { id: 'demo-child-3', name: 'けんた', age: 5 },
];

export const DEMO_RECORDS = [
    {
        id: 'demo-rec-1',
        childId: 'demo-child-1',
        childName: 'たろう',
        date: '2026-02-18',
        text: '今日は積み木で高いタワーを作ることができました！途中で崩れても諦めずに何度も挑戦していました。お絵かきは途中で「できない」と言って泣いてしまいました。ひらがなの「あ」を自分で書けるようになりました。',
        analysis: {
            can_do: [
                { tag: '積み木で高いタワーを作る', domain: 'other' },
                { tag: '諦めずに何度も挑戦する', domain: 'other' },
                { tag: 'ひらがな「あ」を書く', domain: 'study' },
            ],
            likes: [
                { tag: '積み木遊び', domain: 'other' },
                { tag: '繰り返し挑戦すること', domain: 'other' },
            ],
            dislikes: [
                { tag: 'お絵かき', domain: 'other' },
            ],
            challenging: [
                { tag: 'お絵かきで思い通りに描くこと', domain: 'other' },
            ],
            summary: '積み木遊びで粘り強さを発揮。お絵かきは苦手意識あり。ひらがなの学習に進歩が見られた。',
        },
        createdAt: new Date('2026-02-18T10:00:00'),
    },
    {
        id: 'demo-rec-2',
        childId: 'demo-child-1',
        childName: 'たろう',
        date: '2026-02-17',
        text: '砂場で友達と一緒にお城を作って楽しんでいました。虫が近くに来ると大きな声で泣いてしまいました。ハサミを使った工作は少し難しそうでした。1から10まで数えることができました。',
        analysis: {
            can_do: [
                { tag: '友達と協力して遊ぶ', domain: 'other' },
                { tag: '砂場でお城を作る', domain: 'other' },
                { tag: '1から10まで数える', domain: 'study' },
            ],
            likes: [
                { tag: '砂場遊び', domain: 'other' },
                { tag: '友達との共同作業', domain: 'other' },
                { tag: '数を数えること', domain: 'study' },
            ],
            dislikes: [
                { tag: '虫', domain: 'other' },
                { tag: '工作', domain: 'other' },
            ],
            challenging: [
                { tag: 'ハサミを使った細かい作業', domain: 'other' },
                { tag: '11以上の数を数えること', domain: 'study' },
            ],
            summary: '友達との協調性が育っている。虫が苦手で工作はできない。数の学習は意欲的。',
        },
        createdAt: new Date('2026-02-17T10:00:00'),
    },
    {
        id: 'demo-rec-3',
        childId: 'demo-child-2',
        childName: 'はなこ',
        date: '2026-02-18',
        text: 'お絵かきが大好きで今日も1時間以上集中して描いていました。色使いがとても豊かです。ブロック遊びは「難しい」と言ってすぐにやめてしまいます。給食のピーマンは今日も食べられませんでした。絵本の読み聞かせではひらがなをいくつか読めるようになってきています。',
        analysis: {
            can_do: [
                { tag: '長時間集中してお絵かきをする', domain: 'other' },
                { tag: '豊かな色使いで絵を描く', domain: 'other' },
                { tag: 'ひらがなをいくつか読める', domain: 'study' },
            ],
            likes: [
                { tag: 'お絵かき', domain: 'other' },
                { tag: '色鉛筆', domain: 'other' },
                { tag: '絵本の読み聞かせ', domain: 'study' },
            ],
            dislikes: [
                { tag: 'ピーマン', domain: 'other' },
                { tag: 'ブロック遊び', domain: 'other' },
            ],
            challenging: [
                { tag: 'ブロックで形を作ること', domain: 'other' },
                { tag: '苦手な食べ物を食べること', domain: 'other' },
                { tag: 'ひらがなを自分で書くこと', domain: 'study' },
            ],
            summary: 'お絵かきへの集中力が高い。ブロック遊びと偏食に課題あり。ひらがなへの興味が芽生えている。',
        },
        createdAt: new Date('2026-02-18T10:00:00'),
    },
    {
        id: 'demo-rec-4',
        childId: 'demo-child-3',
        childName: 'けんた',
        date: '2026-02-18',
        text: '今日は縄跳びで10回連続跳べるようになりました！本人もとても嬉しそうでした。読み聞かせの時間は集中して聞けていました。着替えはまだ時間がかかりますが、自分でやろうとする姿勢が見られます。簡単な足し算（1+1、2+1など）に興味を持ち始めています。',
        analysis: {
            can_do: [
                { tag: '縄跳びを10回連続跳ぶ', domain: 'other' },
                { tag: '読み聞かせに集中して参加する', domain: 'study' },
            ],
            likes: [
                { tag: '縄跳び', domain: 'other' },
                { tag: '読み聞かせ', domain: 'study' },
                { tag: '体を動かすこと', domain: 'other' },
                { tag: '簡単な足し算', domain: 'study' },
            ],
            dislikes: [],
            challenging: [
                { tag: '素早く着替えること', domain: 'other' },
                { tag: '繰り上がりのある計算', domain: 'study' },
            ],
            summary: '運動面で大きな成長。着替えは時間がかかるが自立心が育っている。算数への興味が芽生えている。',
        },
        createdAt: new Date('2026-02-18T10:00:00'),
    },
];

export const DEMO_MATRIX = {
    'demo-child-1': {
        childName: 'たろう',
        recordCount: 2,
        likes_can_do: ['積み木で高いタワーを作る', '砂場でお城を作る', '友達と協力して遊ぶ'],
        likes_challenging: ['繰り返し挑戦すること（まだ成功率が低い）', '友達との長時間の共同作業'],
        dislikes_can_do: ['工作の参加（嫌がりながらも完成させる）'],
        dislikes_challenging: ['お絵かきで思い通りに描くこと', 'ハサミを使った細かい作業', '虫が近くにいる状況での活動'],
        insight: 'たろうさんは体を使った遊びや友達との協力が得意です。お絵かきや工作など手先を使う活動に苦手意識があるため、まずは簡単な工作から始めて成功体験を積ませてあげると良いでしょう。虫への恐怖は無理に克服させず、距離を保ちながら慣れさせていくアプローチが効果的です。',
    },
    'demo-child-2': {
        childName: 'はなこ',
        recordCount: 1,
        likes_can_do: ['長時間集中してお絵かきをする', '豊かな色使いで絵を描く', '自分のペースで創作活動をする'],
        likes_challenging: ['大きな作品を仕上げること', '友達と一緒にお絵かきをすること'],
        dislikes_can_do: [],
        dislikes_challenging: ['ブロックで形を作ること', 'ピーマンなど苦手な食べ物を食べること', '構造的な遊び（ブロック・パズル）'],
        insight: 'はなこさんはお絵かきへの集中力と創造性が際立っています。この強みを活かして、ブロック遊びも「お城を作って絵に描こう」など絵と組み合わせると取り組みやすくなるかもしれません。食事については無理強いせず、少量から試す機会を設けましょう。',
    },
    'demo-child-3': {
        childName: 'けんた',
        recordCount: 1,
        likes_can_do: ['縄跳びを10回連続跳ぶ', '読み聞かせに集中して参加する', '体を動かす活動全般'],
        likes_challenging: ['縄跳びのさらに難しい技（二重跳びなど）', '長い物語の読み聞かせ'],
        dislikes_can_do: [],
        dislikes_challenging: ['素早く着替えること', '細かい手順が必要な着替え'],
        insight: 'けんたさんは運動能力が高く、目標に向かって努力できる力があります。着替えについては、ゲーム感覚でタイムを計るなど楽しみながら練習できる工夫をすると改善が期待できます。読み聞かせへの集中力も高く、知的好奇心が旺盛です。',
    },
};

export const DEMO_GOALS = [
    {
        id: 'demo-goal-1',
        childId: 'demo-child-1',
        text: 'ひらがなの「あ」〜「お」を書けるようになる',
        type: 'goal',
        deadline: '2026-03-31',
        completed: false,
        createdAt: new Date('2026-02-01'),
    },
    {
        id: 'demo-goal-2',
        childId: 'demo-child-1',
        text: 'お絵かきを楽しめるようになる',
        type: 'challenge',
        deadline: '2026-08-31',
        completed: false,
        createdAt: new Date('2026-02-01'),
    },
    {
        id: 'demo-goal-3',
        childId: 'demo-child-1',
        text: '積み木で10段以上のタワーを作る',
        type: 'goal',
        deadline: '2026-03-15',
        completed: true,
        createdAt: new Date('2026-01-15'),
    },
    {
        id: 'demo-goal-4',
        childId: 'demo-child-2',
        text: 'ブロックで簡単な形を作れるようになる',
        type: 'goal',
        deadline: '2026-03-31',
        completed: false,
        createdAt: new Date('2026-02-05'),
    },
    {
        id: 'demo-goal-5',
        childId: 'demo-child-2',
        text: 'ひらがなを5文字以上読めるようになる',
        type: 'challenge',
        deadline: '2026-07-31',
        completed: false,
        createdAt: new Date('2026-02-05'),
    },
    {
        id: 'demo-goal-6',
        childId: 'demo-child-3',
        text: '自分で着替えを5分以内にできるようになる',
        type: 'needs',
        deadline: '2026-03-31',
        completed: false,
        createdAt: new Date('2026-02-10'),
    },
    {
        id: 'demo-goal-7',
        childId: 'demo-child-3',
        text: '1桁の足し算ができるようになる',
        type: 'goal',
        deadline: '2026-08-31',
        completed: false,
        createdAt: new Date('2026-02-10'),
    },
];

import {
    collection,
    addDoc,
    getDocs,
    doc,
    setDoc,
    getDoc,
    query,
    orderBy,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

/**
 * 児童一覧を取得する
 */
export async function getChildren() {
    if (!db) return [];
    try {
        const q = query(collection(db, 'children'), orderBy('name', 'asc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
        }));
    } catch (error) {
        console.error('児童情報の取得エラー:', error);
        throw new Error('児童情報の取得中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 新規児童を登録する
 */
export async function addChild(childData, idToken) {
    if (!db) throw new Error('Firebase未設定のため登録できません。.env.local を設定してください。');
    try {
        const docRef = await addDoc(collection(db, 'children'), {
            ...childData,
            createdAt: serverTimestamp(),
        });
        return docRef.id;
    } catch (error) {
        console.error('児童登録エラー:', error);
        throw new Error('児童の登録中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 児童のプロフィール情報（保護者ニーズ・目標・課題）を取得する
 */
export async function getChildProfile(childId) {
    if (!db) return null;
    try {
        const docRef = doc(db, 'childProfiles', childId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
            return { id: snap.id, ...snap.data() };
        }
        return null;
    } catch (error) {
        console.error('プロフィール取得エラー:', error);
        return null;
    }
}

/**
 * 児童のプロフィール情報を保存（上書き）する
 */
export async function saveChildProfile(childId, profileData) {
    if (!db) throw new Error('Firebase未設定のため保存できません。');
    try {
        const docRef = doc(db, 'childProfiles', childId);
        await setDoc(docRef, {
            ...profileData,
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (error) {
        console.error('プロフィール保存エラー:', error);
        throw new Error('プロフィールの保存中にエラーが発生しました: ' + error.message);
    }
}

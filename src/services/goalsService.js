import {
    collection,
    addDoc,
    getDocs,
    doc,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

/**
 * 児童の目標一覧を取得する
 */
export async function getGoals(childId) {
    if (!db) return [];
    try {
        const q = query(
            collection(db, 'goals'),
            where('childId', '==', childId),
            orderBy('createdAt', 'desc')
        );
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            completedAt: doc.data().completedAt?.toDate() || null,
        }));
    } catch (error) {
        console.error('目標取得エラー:', error);
        return [];
    }
}

/**
 * 新規目標を追加する
 */
export async function addGoal(goalData) {
    if (!db) throw new Error('Firebase未設定のため保存できません。');
    try {
        const docRef = await addDoc(collection(db, 'goals'), {
            ...goalData,
            completed: false,
            createdAt: serverTimestamp(),
        });
        return docRef.id;
    } catch (error) {
        console.error('目標追加エラー:', error);
        throw new Error('目標の追加中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 目標を更新する（達成チェックなど）
 */
export async function updateGoal(goalId, data) {
    if (!db) throw new Error('Firebase未設定のため更新できません。');
    try {
        const docRef = doc(db, 'goals', goalId);
        await updateDoc(docRef, {
            ...data,
            updatedAt: serverTimestamp(),
        });
    } catch (error) {
        console.error('目標更新エラー:', error);
        throw new Error('目標の更新中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 目標を削除する
 */
export async function deleteGoal(goalId) {
    if (!db) throw new Error('Firebase未設定のため削除できません。');
    try {
        const docRef = doc(db, 'goals', goalId);
        await deleteDoc(docRef);
    } catch (error) {
        console.error('目標削除エラー:', error);
        throw new Error('目標の削除中にエラーが発生しました: ' + error.message);
    }
}

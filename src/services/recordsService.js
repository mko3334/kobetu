import { collection, getDocs, query, where, orderBy, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

/**
 * 特定の児童の記録を全件取得する
 */
export async function getRecordsByChild(childId) {
    if (!db) return [];
    try {
        const q = query(
            collection(db, 'records'),
            where('childId', '==', childId),
            orderBy('createdAt', 'desc')
        );
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
        }));
    } catch (error) {
        console.error('児童別記録の取得エラー:', error);
        throw new Error('記録の取得中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 日常記録をFirestoreに保存する
 */
export async function saveRecord(record) {
    if (!db) throw new Error('Firebase未設定のため保存できません。.env.local を設定してください。');
    try {
        const docRef = await addDoc(collection(db, 'records'), {
            ...record,
            createdAt: serverTimestamp(),
        });
        return docRef.id;
    } catch (error) {
        console.error('記録の保存エラー:', error);
        throw new Error('記録の保存中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 記録一覧を取得する
 */
export async function getRecords(childId = null) {
    if (!db) return [];
    try {
        let q;
        if (childId) {
            q = query(
                collection(db, 'records'),
                where('childId', '==', childId),
                orderBy('createdAt', 'desc')
            );
        } else {
            q = query(collection(db, 'records'), orderBy('createdAt', 'desc'));
        }

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
        }));
    } catch (error) {
        console.error('記録の取得エラー:', error);
        throw new Error('記録の取得中にエラーが発生しました: ' + error.message);
    }
}

/**
 * 日常記録の特定のフィールドを更新する
 */
export async function updateRecord(recordId, updateData) {
    if (!db) throw new Error('Firebase未設定のため更新できません。');
    try {
        const docRef = doc(db, 'records', recordId);
        await updateDoc(docRef, updateData);
    } catch (error) {
        console.error('記録の更新エラー:', error);
        throw new Error('記録の更新中にエラーが発生しました: ' + error.message);
    }
}

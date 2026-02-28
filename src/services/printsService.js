import { collection, getDocs, query, where, orderBy, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

/**
 * プリント情報をFirestoreに保存する
 */
export async function savePrint(printData) {
    if (!db) throw new Error('Firebase未設定のため保存できません。.env.local を設定してください。');
    try {
        const docRef = await addDoc(collection(db, 'prints'), {
            ...printData,
            createdAt: serverTimestamp(),
        });
        return docRef.id;
    } catch (error) {
        console.error('プリントの保存エラー:', error);
        throw new Error('プリントの保存中にエラーが発生しました: ' + error.message);
    }
}

/**
 * プリント一覧を取得する
 */
export async function getPrints(childId = null) {
    if (!db) return [];
    try {
        let q;
        if (childId) {
            q = query(
                collection(db, 'prints'),
                where('childId', '==', childId),
                orderBy('createdAt', 'desc')
            );
        } else {
            q = query(collection(db, 'prints'), orderBy('createdAt', 'desc'));
        }

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
        }));
    } catch (error) {
        console.error('プリントの取得エラー:', error);
        throw new Error('プリントの取得中にエラーが発生しました: ' + error.message);
    }
}

/**
 * プリントを削除する
 */
export async function deletePrint(printId) {
    if (!db) throw new Error('Firebase未設定のため削除できません。');
    try {
        await deleteDoc(doc(db, 'prints', printId));
    } catch (error) {
        console.error('プリントの削除エラー:', error);
        throw new Error('プリントの削除中にエラーが発生しました: ' + error.message);
    }
}

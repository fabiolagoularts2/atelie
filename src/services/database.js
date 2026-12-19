import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, OWNER_EMAIL } from '../config/firebase';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../utils/constants';
import { formatWhatsAppNumber, sortByCreatedDesc } from '../utils/formatters';

export async function checkIsUserAdmin(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return { authorized: false, role: null };
  if (normalized === OWNER_EMAIL) {
    return { authorized: true, role: 'owner' };
  }
  const snap = await getDoc(doc(db, 'admins', normalized));
  if (snap.exists() && snap.data()?.active === true) {
    return { authorized: true, role: snap.data()?.role || 'admin' };
  }
  return { authorized: false, role: null };
}

export async function recordAdminLogin(user) {
  const normalized = String(user?.email || '').trim().toLowerCase();
  if (!normalized) return;
  try {
    await setDoc(
      doc(db, 'admins', normalized),
      {
        email: normalized,
        name: user.displayName || (normalized === OWNER_EMAIL ? 'Proprietária' : 'Administradora'),
        role: normalized === OWNER_EMAIL ? 'owner' : 'admin',
        active: true,
        lastLoginAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-blocking audit stamp
  }
}

export function subscribeProducts(onData, onError) {
  return onSnapshot(
    collection(db, 'products'),
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        active: true,
        featured: false,
        ...d.data(),
      }));
      onData(sortByCreatedDesc(list));
    },
    (err) => onError?.(err)
  );
}

export function subscribeCategories(onData, onError) {
  return onSnapshot(
    collection(db, 'categories'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export function subscribeGallery(onData, onError) {
  return onSnapshot(
    collection(db, 'gallery'),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(sortByCreatedDesc(list));
    },
    (err) => onError?.(err)
  );
}

export function subscribePublicReviews(onData, onError) {
  const q = query(collection(db, 'reviews'), where('approved', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(sortByCreatedDesc(list));
    },
    (err) => onError?.(err)
  );
}

export function subscribeAllReviews(onData, onError) {
  return onSnapshot(
    collection(db, 'reviews'),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(sortByCreatedDesc(list));
    },
    (err) => onError?.(err)
  );
}

export function subscribeOrders(onData, onError) {
  return onSnapshot(
    collection(db, 'orders'),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(sortByCreatedDesc(list));
    },
    (err) => onError?.(err)
  );
}

export function subscribeAdmins(onData, onError) {
  return onSnapshot(
    collection(db, 'admins'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          if (a.email === OWNER_EMAIL) return -1;
          if (b.email === OWNER_EMAIL) return 1;
          return (a.email || '').localeCompare(b.email || '');
        });
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export function subscribeSettings(onData, onError) {
  return onSnapshot(
    doc(db, 'settings', 'store'),
    (snap) => {
      if (snap.exists()) {
        onData({ ...DEFAULT_SETTINGS, ...snap.data() });
      } else {
        onData({ ...DEFAULT_SETTINGS });
      }
    },
    (err) => onError?.(err)
  );
}

export async function createProduct(payload) {
  const ref = await addDoc(collection(db, 'products'), {
    name: payload.name.trim(),
    category: payload.category,
    price: (payload.price || '').trim(),
    description: (payload.description || '').trim(),
    imageUrl: (payload.imageUrl || '').trim(),
    active: payload.active !== false,
    featured: Boolean(payload.featured),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateProduct(id, payload) {
  await updateDoc(doc(db, 'products', id), {
    name: payload.name.trim(),
    category: payload.category,
    price: (payload.price || '').trim(),
    description: (payload.description || '').trim(),
    imageUrl: (payload.imageUrl || '').trim(),
    active: payload.active !== false,
    featured: Boolean(payload.featured),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, 'products', id));
}

export async function seedDefaultCategories(excludeName = null) {
  const batch = writeBatch(db);
  let order = 0;
  for (const name of DEFAULT_CATEGORIES) {
    if (excludeName && name === excludeName) continue;
    const ref = doc(collection(db, 'categories'));
    batch.set(ref, {
      name,
      order: order++,
      createdAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function createCategory(name, currentCategories) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Informe o nome da categoria.');

  if (currentCategories.length === 0) {
    await seedDefaultCategories();
  }

  const maxOrder = currentCategories.reduce(
    (acc, c) => Math.max(acc, c.order ?? 0),
    DEFAULT_CATEGORIES.length
  );

  const ref = await addDoc(collection(db, 'categories'), {
    name: trimmed,
    order: maxOrder + 1,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCategory(
  id,
  name,
  order,
  oldName = null,
  relatedProducts = [],
  relatedGallery = []
) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Informe o nome da categoria.');

  const batch = writeBatch(db);
  batch.update(doc(db, 'categories', id), {
    name: trimmed,
    order: Number(order) || 0,
    updatedAt: serverTimestamp(),
  });

  if (oldName && oldName !== trimmed) {
    for (const prod of relatedProducts) {
      if (prod.category === oldName && prod.id) {
        batch.update(doc(db, 'products', prod.id), {
          category: trimmed,
          updatedAt: serverTimestamp(),
        });
      }
    }
    for (const item of relatedGallery) {
      if (item.category === oldName && item.id) {
        batch.update(doc(db, 'gallery', item.id), {
          category: trimmed,
          updatedAt: serverTimestamp(),
        });
      }
    }
  }

  await batch.commit();
}

export async function deleteCategory(id) {
  await deleteDoc(doc(db, 'categories', id));
}

export async function createGalleryItem({ imageUrl, category, caption }) {
  const ref = await addDoc(collection(db, 'gallery'), {
    imageUrl: imageUrl.trim(),
    category: category || DEFAULT_CATEGORIES[0],
    caption: (caption || '').trim(),
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateGalleryItem(id, { category, caption }) {
  await updateDoc(doc(db, 'gallery', id), {
    category,
    caption: (caption || '').trim(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteGalleryItem(id) {
  await deleteDoc(doc(db, 'gallery', id));
}

export async function createOrder(orderForm) {
  const ref = await addDoc(collection(db, 'orders'), {
    name: orderForm.name.trim(),
    phone: (orderForm.phone || '').trim(),
    category: orderForm.category,
    theme: (orderForm.theme || '').trim(),
    eventDate: (orderForm.eventDate || '').trim(),
    quantity: (orderForm.quantity || '').trim(),
    notes: (orderForm.notes || '').trim(),
    status: 'novo',
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateOrderStatus(id, status, internalNote = undefined) {
  const payload = { status, updatedAt: serverTimestamp() };
  if (internalNote !== undefined) payload.internalNote = internalNote.trim();
  await updateDoc(doc(db, 'orders', id), payload);
}

export async function deleteOrder(id) {
  await deleteDoc(doc(db, 'orders', id));
}

export async function createReview({ name, city, message, rating }) {
  const ref = await addDoc(collection(db, 'reviews'), {
    name: name.trim(),
    city: (city || '').trim(),
    message: message.trim(),
    rating: Number(rating) || 5,
    approved: false,
    adminReply: '',
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateReviewModeration(id, { approved, adminReply }) {
  const payload = { updatedAt: serverTimestamp() };
  if (typeof approved === 'boolean') payload.approved = approved;
  if (typeof adminReply === 'string') payload.adminReply = adminReply.trim();
  await updateDoc(doc(db, 'reviews', id), payload);
}

export async function deleteReview(id) {
  await deleteDoc(doc(db, 'reviews', id));
}

export async function saveAdminUser({ email, name, role, active }) {
  const normalized = email.trim().toLowerCase();
  await setDoc(
    doc(db, 'admins', normalized),
    {
      email: normalized,
      name: (name || '').trim() || 'Administradora',
      role: normalized === OWNER_EMAIL ? 'owner' : role || 'admin',
      active: normalized === OWNER_EMAIL ? true : Boolean(active),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function deleteAdminUser(email) {
  const normalized = email.trim().toLowerCase();
  if (normalized === OWNER_EMAIL) {
    throw new Error('Não é possível remover a administradora proprietária.');
  }
  await deleteDoc(doc(db, 'admins', normalized));
}

export async function saveStoreSettings(settingsForm) {
  const cleaned = {
    ...DEFAULT_SETTINGS,
    ...settingsForm,
    brandName: (settingsForm.brandName || DEFAULT_SETTINGS.brandName).trim(),
    subtitle: (settingsForm.subtitle || '').trim(),
    heroBadge: (settingsForm.heroBadge || '').trim(),
    heroTitle: (settingsForm.heroTitle || DEFAULT_SETTINGS.heroTitle).trim(),
    heroDescription: (settingsForm.heroDescription || '').trim(),
    whatsapp: formatWhatsAppNumber(settingsForm.whatsapp),
    instagram: (settingsForm.instagram || '').trim(),
    city: (settingsForm.city || '').trim(),
    businessHours: (settingsForm.businessHours || '').trim(),
    deliveryNotice: (settingsForm.deliveryNotice || '').trim(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'settings', 'store'), cleaned, { merge: true });
  return cleaned;
}

export async function restoreBackupJson(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Arquivo de backup inválido.');
  }
  let restoredCount = 0;

  if (data.settings && typeof data.settings === 'object') {
    await saveStoreSettings(data.settings);
    restoredCount++;
  }

  const restoreCollection = async (items, colName) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const { id, ...rest } = item;
      const ref = id ? doc(db, colName, String(id)) : doc(collection(db, colName));
      await setDoc(ref, { ...rest, restoredAt: serverTimestamp() }, { merge: true });
      restoredCount++;
    }
  };

  await restoreCollection(data.categories, 'categories');
  await restoreCollection(data.products, 'products');
  await restoreCollection(data.gallery, 'gallery');
  await restoreCollection(data.reviews, 'reviews');
  await restoreCollection(data.orders, 'orders');

  return restoredCount;
}

export async function runFirestoreHealthCheck() {
  const testRef = doc(db, 'healthcheck', 'admin_ping');
  await setDoc(testRef, { checkedAt: serverTimestamp(), ok: true });
  const snap = await getDoc(testRef);
  await deleteDoc(testRef);
  if (!snap.exists()) {
    throw new Error('Escrita aparentemente concluída, mas leitura não retornou o documento.');
  }
  return true;
}

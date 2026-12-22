import { getApiConfig } from './global.js';

/**
 * API-хелпер для управления whitelist админов (AdminEmail).
 * Все запросы идут с credentials: 'include' — cookies access_token/refresh_token
 * автоматически подставляются бэкендом admin-backend.
 *
 * Эндпоинты (admin-backend, префикс /api):
 *   GET    /admin-emails        — список
 *   POST   /admin-emails        — добавить { email }
 *   DELETE /admin-emails/:email — убрать
 */

const BASE = `${getApiConfig().baseURL}/admin-emails`;

/**
 * Получить список email из whitelist.
 * @returns {Promise<Array<{id:number,email:string,createdBy:number|null,createdAt:string}>>}
 */
export const fetchAdminEmails = async () => {
  const res = await fetch(BASE, {
    method: 'GET',
    headers: getApiConfig().headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Ошибка загрузки списка админов (${res.status})`);
  }
  return res.json();
};

/**
 * Добавить email в whitelist.
 * @param {string} email — должен быть в домене @tpu.ru
 */
export const addAdminEmail = async (email) => {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { ...getApiConfig().headers, 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Не удалось добавить email (${res.status})`);
  }
  return res.json();
};

/**
 * Удалить email из whitelist.
 * @param {string} email
 */
export const removeAdminEmail = async (email) => {
  const res = await fetch(`${BASE}/${encodeURIComponent(email)}`, {
    method: 'DELETE',
    headers: getApiConfig().headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Не удалось удалить email (${res.status})`);
  }
  return res.json();
};

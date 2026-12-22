import { getApiConfig } from './global.js';

/**
 * API-хелпер для управления пользователями (админка).
 * Все запросы идут с credentials: 'include'.
 *
 * Эндпоинты (admin-backend, префикс /api):
 *   GET    /users           — список
 *   GET    /users/:id       — один пользователь
 *   PATCH  /users/:id       — обновить (role, totalPoints, и т.д.)
 *   DELETE /users/:id       — удалить
 *   POST   /users/:id/points — начислить/списать баллы
 */

const BASE = `${getApiConfig().baseURL}/users`;

/**
 * Получить список всех пользователей.
 * @returns {Promise<Array>}
 */
export const fetchUsers = async () => {
  const res = await fetch(BASE, {
    method: 'GET',
    headers: getApiConfig().headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Ошибка загрузки пользователей (${res.status})`);
  }
  return res.json();
};

/**
 * Обновить пользователя.
 * @param {number} id
 * @param {object} patch — { role?, totalPoints?, firstName?, ... }
 */
export const updateUser = async (id, patch) => {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PATCH',
    headers: { ...getApiConfig().headers, 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Не удалось обновить пользователя (${res.status})`);
  }
  return res.json();
};

/**
 * Снять роль админа (role: ADMIN → USER).
 * Вариант A: PATCH /api/users/:id { role: 'USER' }.
 * @param {number} id
 */
export const demoteAdmin = (id) => updateUser(id, { role: 'USER' });

/**
 * Назначить роль админа (role: USER → ADMIN).
 * @param {number} id
 */
export const promoteToAdmin = (id) => updateUser(id, { role: 'ADMIN' });

/**
 * Начислить/списать баллы.
 * @param {number} id
 * @param {number} delta — положительное для начисления, отрицательное для списания
 * @param {string} reason
 */
export const adjustUserPoints = async (id, delta, reason) => {
  const res = await fetch(`${BASE}/${id}/points`, {
    method: 'POST',
    headers: { ...getApiConfig().headers, 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ delta, reason }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Не удалось изменить баллы (${res.status})`);
  }
  return res.json();
};

/**
 * Удалить пользователя.
 * @param {number} id
 */
export const deleteUser = async (id) => {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'DELETE',
    headers: getApiConfig().headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Не удалось удалить пользователя (${res.status})`);
  }
  return res.json();
};

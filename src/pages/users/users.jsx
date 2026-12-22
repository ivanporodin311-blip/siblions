import React, { useEffect, useState, useCallback } from "react";
import { useAppStore } from "../../store/useAppStore";
import {
  fetchUsers,
  demoteAdmin,
  promoteToAdmin,
  adjustUserPoints,
  deleteUser,
} from "../../api/users";
import "./users.css";

const UsersPage = () => {
  const { authSliceMethods } = useAppStore();
  const userData = authSliceMethods.getUserData();
  const currentUserId = userData?.id;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("ALL");
  const [actionLoading, setActionLoading] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      setError(null);
      const list = await fetchUsers();
      setUsers(list);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleRole = async (user) => {
    const action = user.role === "ADMIN" ? "Снять" : "Назначить";
    if (!window.confirm(`${action} админом: ${user.email}?`)) return;
    setActionLoading(user.id);
    try {
      if (user.role === "ADMIN") {
        await demoteAdmin(user.id);
      } else {
        await promoteToAdmin(user.id);
      }
      await loadUsers();
    } catch (e) {
      setError(e.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleAdjustPoints = async (user) => {
    const input = window.prompt(
      `Начислить/списать баллы для ${user.email}.\nТекущий баланс: ${user.totalPoints}.\nВведите число (положительное — начислить, отрицательное — списать):`,
      "50",
    );
    if (input === null) return;
    const delta = parseInt(input, 10);
    if (isNaN(delta)) {
      alert("Введите число");
      return;
    }
    const reason = window.prompt("Причина:", "Ручная корректировка баллов");
    if (!reason) return;
    setActionLoading(user.id);
    try {
      await adjustUserPoints(user.id, delta, reason);
      await loadUsers();
    } catch (e) {
      setError(e.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Удалить пользователя ${user.email}? Это действие необратимо.`)) return;
    setActionLoading(user.id);
    try {
      await deleteUser(user.id);
      await loadUsers();
    } catch (e) {
      setError(e.message);
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = users.filter((u) => {
    const matchesSearch =
      !search ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      `${u.lastName || ""} ${u.firstName || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
    const matchesRole = filterRole === "ALL" || u.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const getFullName = (u) =>
    [u.lastName, u.firstName, u.middleName].filter(Boolean).join(" ") || u.email;

  if (loading) {
    return (
      <section className="usersPage">
        <h1 className="usersTitle">Пользователи</h1>
        <p className="usersLoading">Загрузка...</p>
      </section>
    );
  }

  return (
    <section className="usersPage">
      <h1 className="usersTitle">Пользователи</h1>

      {error && <div className="usersError">{error}</div>}

      <div className="usersToolbar">
        <input
          type="text"
          className="usersSearch"
          placeholder="Поиск по имени или email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="usersFilter"
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
        >
          <option value="ALL">Все роли</option>
          <option value="ADMIN">Администраторы</option>
          <option value="USER">Пользователи</option>
        </select>
        <span className="usersCount">Всего: {filtered.length}</span>
      </div>

      <div className="usersTableWrap">
        <table className="usersTable">
          <thead>
            <tr>
              <th>ID</th>
              <th>ФИО</th>
              <th>Email</th>
              <th>Группа</th>
              <th>Роль</th>
              <th>Баллы</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className={u.role === "ADMIN" ? "usersRowAdmin" : ""}>
                <td className="usersCellId">{u.id}</td>
                <td className="usersCellName">{getFullName(u)}</td>
                <td className="usersCellEmail">{u.email}</td>
                <td className="usersCellGroup">{u.group || "—"}</td>
                <td className="usersCellRole">
                  <span
                    className={`usersRoleBadge ${
                      u.role === "ADMIN" ? "usersRoleAdmin" : "usersRoleUser"
                    }`}
                  >
                    {u.role === "ADMIN" ? "Админ" : "Пользователь"}
                  </span>
                </td>
                <td className="usersCellPoints">{u.totalPoints}</td>
                <td className="usersCellActions">
                  <button
                    type="button"
                    className={`usersActionBtn ${
                      u.role === "ADMIN" ? "usersDemoteBtn" : "usersPromoteBtn"
                    }`}
                    onClick={() => handleToggleRole(u)}
                    disabled={actionLoading === u.id || u.id === currentUserId}
                    title={
                      u.id === currentUserId
                        ? "Нельзя изменить свою роль"
                        : u.role === "ADMIN"
                          ? "Снять роль админа"
                          : "Назначить админом"
                    }
                  >
                    {u.role === "ADMIN" ? "Снять админа" : "Назначить админом"}
                  </button>
                  <button
                    type="button"
                    className="usersPointsBtn"
                    onClick={() => handleAdjustPoints(u)}
                    disabled={actionLoading === u.id}
                  >
                    Баллы
                  </button>
                  <button
                    type="button"
                    className="usersDeleteBtn"
                    onClick={() => handleDelete(u)}
                    disabled={actionLoading === u.id || u.id === currentUserId}
                    title={u.id === currentUserId ? "Нельзя удалить себя" : "Удалить пользователя"}
                  >
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default UsersPage;

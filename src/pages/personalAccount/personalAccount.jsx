import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import { oauthRedirect } from "../../Services/authHandler";
import {
  fetchAdminEmails,
  addAdminEmail,
  removeAdminEmail,
} from "../../api/adminEmails";
import "./personalAccount.css";

const PersonalAccountPage = () => {
  const navigate = useNavigate();
  const { authSlice, authSliceMethods } = useAppStore();

  console.log('🔍 Рендер PersonalAccountPage');
  console.log('🔍 isAuthenticated:', authSlice.isAuthenticated);
  console.log('🔍 isLoading:', authSlice.isLoading);

  const userData = useMemo(() => {
    const data = authSliceMethods.getUserData();
    // Данные приходят в формате { message: "...", user: {...} }
    // Поэтому берем data.user
    return data?.user || data;
  }, [authSlice.user, authSliceMethods]);

  // ─── Whitelist админов (виден только role === 'ADMIN') ──────────────────
  const isAdmin = userData?.role === "ADMIN";
  const [adminEmails, setAdminEmails] = useState([]);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [adminEmailsError, setAdminEmailsError] = useState(null);
  const [adminEmailsLoading, setAdminEmailsLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        setAdminEmailsError(null);
        const list = await fetchAdminEmails();
        if (!cancelled) setAdminEmails(list);
      } catch (e) {
        if (!cancelled) setAdminEmailsError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  const reloadAdminEmails = async () => {
    try {
      setAdminEmailsError(null);
      const list = await fetchAdminEmails();
      setAdminEmails(list);
    } catch (e) {
      setAdminEmailsError(e.message);
    }
  };

  const handleAddAdminEmail = async () => {
    const email = newAdminEmail.trim();
    if (!email) return;
    setAdminEmailsLoading(true);
    try {
      await addAdminEmail(email);
      setNewAdminEmail("");
      await reloadAdminEmails();
    } catch (e) {
      setAdminEmailsError(e.message);
    } finally {
      setAdminEmailsLoading(false);
    }
  };

  const handleRemoveAdminEmail = async (email) => {
    if (!window.confirm(`Убрать ${email} из whitelist админов?`)) return;
    setAdminEmailsLoading(true);
    try {
      await removeAdminEmail(email);
      await reloadAdminEmails();
    } catch (e) {
      setAdminEmailsError(e.message);
    } finally {
      setAdminEmailsLoading(false);
    }
  };

  // Формируем полное ФИО из полей firstName, lastName, middleName
  const getFullName = (user) => {
    if (!user) return "Пользователь ТПУ";

    const parts = [];
    if (user.lastName) parts.push(user.lastName);
    if (user.firstName) parts.push(user.firstName);
    if (user.middleName) parts.push(user.middleName);

    return parts.length > 0 ? parts.join(" ") : "Пользователь ТПУ";
  };

  // Получаем русское название роли
  const getRoleName = (role) => {
    const roles = {
      'student': 'Студент',
      'teacher': 'Преподаватель',
      'admin': 'Администратор',
      'ADMIN': 'Администратор',
      'USER': 'Пользователь',
    };
    return roles[role] || role || "Роль не указана";
  };

  const handleLogin = () => {
    console.log("Кнопка входа нажата!");
    localStorage.setItem("appCurrentPage", "personalAccount");
    oauthRedirect();
  };

  const handleLogout = () => {
    console.log('🖱️ КНОПКА ВЫХОДА НАЖАТА 🖱️');
    (async () => {
      try {
        console.log('👉 Вызываю authSliceMethods.logout()');
        await authSliceMethods.logout();
        console.log('👉 logout завершён, делаю navigate');
        navigate("/events");
      } catch (error) {
        console.error("❌ Ошибка при выходе:", error);
      }
    })();
  };

  if (!authSlice.isAuthenticated) {
    return (
      <section className="personalAccountPage">
        <div className="accountTitleSection">
          <h1 className="personalAccountTitle">Личный кабинет</h1>
          <button
            type="button"
            className="accountLoginBtn"
            onClick={handleLogin}
            disabled={authSlice.isLoading}
          >
            {authSlice.isLoading ? "Загрузка..." : "Войти через ТПУ"}
          </button>
        </div>
        <div className="accountGuestMessage">
          <p>Пожалуйста, авторизуйтесь для доступа к контенту.</p>
        </div>
        {authSlice.error && (
          <div className="authError">
            Ошибка: {authSlice.error}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="personalAccountPage">
      <div className="accountTitleSection">
        <h1 className="personalAccountTitle">Личный кабинет</h1>
        <button
          type="button"
          className="accountLogoutBtn"
          onClick={handleLogout}
          disabled={authSlice.isLoading}
        >
          {authSlice.isLoading ? "Выход..." : "Выйти из аккаунта"}
        </button>
      </div>

      {userData ? (
        <div className="accountInfoContainer">
          <div className="accountHeader">
            <h2 className="accountName">{getFullName(userData)}</h2>
            <div className="accountPosition">
              <p className="positionTitle">
                {getRoleName(userData.role)}
              </p>
            </div>
          </div>

          {/* Черта и почта под ней */}

          <div className="accountSections">
            <p className="accountEmail">{userData.email}</p>
          </div>

          {/* ─── Блок «Админы»: whitelist email + ссылка на управление пользователями ─── */}
          {isAdmin && (
            <div className="adminEmailsBlock">
              <div className="adminNavLinks">
                <button
                  type="button"
                  className="adminNavLink"
                  onClick={() => navigate("/users")}
                >
                  Управление пользователями →
                </button>
              </div>

              <h3 className="adminEmailsTitle">Админы</h3>
              <p className="adminEmailsHint">
                Email из этого списка получат роль ADMIN при следующем входе
                через ТПУ. Удаление из списка не снимает уже выданную роль —
                для этого измените роль пользователя.
              </p>

              <div className="adminEmailsAdd">
                <input
                  type="email"
                  className="adminEmailsInput"
                  placeholder="new.admin@tpu.ru"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddAdminEmail();
                  }}
                  disabled={adminEmailsLoading}
                />
                <button
                  type="button"
                  className="adminEmailsAddBtn"
                  onClick={handleAddAdminEmail}
                  disabled={adminEmailsLoading || !newAdminEmail.trim()}
                >
                  {adminEmailsLoading ? "..." : "Добавить"}
                </button>
              </div>

              {adminEmailsError && (
                <div className="adminEmailsError">{adminEmailsError}</div>
              )}

              <ul className="adminEmailsList">
                {adminEmails.length === 0 && (
                  <li className="adminEmailsEmpty">Список пуст</li>
                )}
                {adminEmails.map((a) => (
                  <li key={a.email} className="adminEmailsItem">
                    <span className="adminEmailsItemEmail">{a.email}</span>
                    <button
                      type="button"
                      className="adminEmailsRemoveBtn"
                      onClick={() => handleRemoveAdminEmail(a.email)}
                      disabled={adminEmailsLoading}
                    >
                      Удалить
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="accountGuestMessage">
          <p>Загрузка данных...</p>
        </div>
      )}

      {authSlice.error && (
        <div className="authError">
          Ошибка: {authSlice.error}
        </div>
      )}
    </section>
  );
};

export default PersonalAccountPage;
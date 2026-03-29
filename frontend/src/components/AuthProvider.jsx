'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../lib/api';
import { getSocket, resetSocket } from '../lib/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const stored = window.localStorage.getItem('token');
    if (!stored) {
      setLoading(false);
      return;
    }

    setToken(stored);

    apiFetch('/auth/me', stored)
      .then((data) => setUser(data.user))
      .catch(() => {
        window.localStorage.removeItem('token');
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!token || !user?._id) return;
    const socket = getSocket(token);
    if (!socket) return;

    const pushNotification = (payload) => {
      setNotifications((prev) => {
        const next = [{ ...payload, read: false, createdAt: Date.now() }, ...prev];
        return next.slice(0, 50);
      });
    };

    const onFriendRequest = (payload) => {
      const name = payload?.from ? `${payload.from.name} ${payload.from.surname}`.trim() : 'Un campeur';
      pushNotification({
        id: `friend-request-${Date.now()}`,
        title: 'Demande d ami',
        body: `${name} veut devenir ami.`,
        link: '/friends',
        type: 'friend-request'
      });
    };

    const onFriendMatched = (payload) => {
      const name = payload?.user ? `${payload.user.name} ${payload.user.surname}`.trim() : 'Nouveau match';
      pushNotification({
        id: `friend-matched-${Date.now()}`,
        title: 'Nouveau match',
        body: `${name} a match avec toi.`,
        link: payload?.chatId ? `/chat/${payload.chatId}` : '/friends',
        type: 'friend-matched'
      });
    };

    const onFriendAccepted = (payload) => {
      const name = payload?.user ? `${payload.user.name} ${payload.user.surname}`.trim() : 'Un ami';
      pushNotification({
        id: `friend-accepted-${Date.now()}`,
        title: 'Demande acceptee',
        body: `${name} a accepte ta demande.`,
        link: payload?.chatId ? `/chat/${payload.chatId}` : '/friends',
        type: 'friend-accepted'
      });
    };

    const onChatNew = (message) => {
      if (!message || message.from === user._id) return;
      pushNotification({
        id: `chat-${message._id || Date.now()}`,
        title: 'Nouveau message',
        body: message.body ? message.body.slice(0, 80) : 'Message recu.',
        link: message.chatId ? `/chat/${message.chatId}` : '/chat',
        type: 'message'
      });
    };

    const onGameInvite = () => {
      pushNotification({
        id: `game-invite-${Date.now()}`,
        title: 'Invitation au jeu',
        body: 'Quelqu un veut jouer au morpion.',
        link: '/chat',
        type: 'game-invite'
      });
    };

    socket.on('friend:request', onFriendRequest);
    socket.on('friend:matched', onFriendMatched);
    socket.on('friend:accepted', onFriendAccepted);
    socket.on('chat:new', onChatNew);
    socket.on('game:invited', onGameInvite);

    return () => {
      socket.off('friend:request', onFriendRequest);
      socket.off('friend:matched', onFriendMatched);
      socket.off('friend:accepted', onFriendAccepted);
      socket.off('chat:new', onChatNew);
      socket.off('game:invited', onGameInvite);
    };
  }, [token, user]);

  const login = (nextToken, nextUser) => {
    window.localStorage.setItem('token', nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const logout = () => {
    window.localStorage.removeItem('token');
    resetSocket();
    setToken(null);
    setUser(null);
    setNotifications([]);
    window.location.href = '/login';
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const clearNotification = (id) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const unreadCount = notifications.filter((item) => !item.read).length;

  const value = useMemo(
    () => ({
      token,
      user,
      setUser,
      login,
      logout,
      loading,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      clearNotification,
      clearAllNotifications
    }),
    [token, user, loading, notifications, unreadCount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);

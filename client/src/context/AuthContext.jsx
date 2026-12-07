import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '@/services/api';
const AuthContext = createContext(undefined);
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(() => localStorage.getItem('wayfound_token'));
    const [isLoading, setIsLoading] = useState(true);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [authModalMode, setAuthModalMode] = useState('login');
    // Verify and fetch profile on load if token is stored
    const refreshUser = useCallback(async () => {
        const storedToken = localStorage.getItem('wayfound_token');
        if (!storedToken) {
            setUser(null);
            setToken(null);
            setIsLoading(false);
            return;
        }
        try {
            const res = await authApi.getMe();
            const currentUser = res?.user || res?.data;
            if (currentUser) {
                setUser(currentUser);
                setToken(storedToken);
            }
            else {
                localStorage.removeItem('wayfound_token');
                setUser(null);
                setToken(null);
            }
        }
        catch (err) {
            console.warn('Session expired or invalid token:', err);
            localStorage.removeItem('wayfound_token');
            setUser(null);
            setToken(null);
        }
        finally {
            setIsLoading(false);
        }
    }, []);
    useEffect(() => {
        refreshUser();
    }, [refreshUser]);
    const login = async (email, password) => {
        const res = await authApi.login({ email, password });
        const currentUser = res?.user || res?.data;
        setUser(currentUser);
        setToken(res.token);
        setIsAuthModalOpen(false);
        return currentUser || null;
    };
    const register = async (name, email, password, phone) => {
        const res = await authApi.register({ name, email, password, phone });
        const currentUser = res?.user || res?.data;
        setUser(currentUser);
        setToken(res.token);
        setIsAuthModalOpen(false);
        return currentUser || null;
    };
    const updateProfile = async (updates) => {
        const res = await authApi.updateProfile(updates);
        const updated = res?.user || res?.data;
        if (updated) {
            setUser(updated);
        }
    };
    const deleteAccount = async () => {
        await authApi.deleteAccount();
        setUser(null);
        setToken(null);
    };
    const logout = async () => {
        await authApi.logout();
        setUser(null);
        setToken(null);
    };
    const openAuthModal = (mode = 'login') => {
        setAuthModalMode(mode);
        setIsAuthModalOpen(true);
    };
    const closeAuthModal = () => {
        setIsAuthModalOpen(false);
    };
    return (<AuthContext.Provider value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        isAuthModalOpen,
        authModalMode,
        login,
        register,
        updateProfile,
        deleteAccount,
        logout,
        refreshUser,
        openAuthModal,
        closeAuthModal,
    }}>
        {children}
    </AuthContext.Provider>);
};
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        // Return safe default state instead of crashing in case of HMR timing or boundary issues
        return {
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            isAuthModalOpen: false,
            authModalMode: 'login',
            login: async () => null,
            register: async () => null,
            logout: async () => { },
            refreshUser: async () => { },
            updateProfile: async () => { },
            deleteAccount: async () => { },
            openAuthModal: () => { },
            closeAuthModal: () => { },
        };
    }
    return context;
};

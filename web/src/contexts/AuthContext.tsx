import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signOut, signInWithPopup, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';

interface AuthContextType {
    user: User | null;
    loading: boolean;
    signInWithGoogle: () => Promise<void>;
    sendLoginLink: (email: string) => Promise<void>;
    completeLoginWithLink: (email: string, windowUrl: string) => Promise<User | null>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setUser(user);
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    const signInWithGoogle = async () => {
        try {
            await signInWithPopup(auth, googleProvider);
        } catch (error) {
            console.error("Google Sign In Error", error);
            throw error;
        }
    };

    const sendLoginLink = async (email: string) => {
        const actionCodeSettings = {
            url: window.location.origin + '/login?finishSignUp=true',
            handleCodeInApp: true,
        };
        try {
            await sendSignInLinkToEmail(auth, email, actionCodeSettings);
            window.localStorage.setItem('emailForSignIn', email);
        } catch (error) {
            console.error("Link Error", error);
            throw error;
        }
    };

    const completeLoginWithLink = async (email: string, windowUrl: string) => {
        if (isSignInWithEmailLink(auth, windowUrl)) {
            try {
                const result = await signInWithEmailLink(auth, email, windowUrl);
                window.localStorage.removeItem('emailForSignIn');
                return result.user;
            } catch (error) {
                console.error("Complete Login Error", error);
                throw error;
            }
        }
        return null;
    };

    const logout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Logout Error", error);
            throw error;
        }
    };

    const value = {
        user,
        loading,
        signInWithGoogle,
        sendLoginLink,
        completeLoginWithLink,
        logout
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

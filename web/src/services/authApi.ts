/**
 * API service for backend communication.
 * Now using Firebase Auth.
 */


export interface SignupResponse {
    message: string;
    user: {
        id: string;
        email: string;
        metadata?: {
            username?: string;
            mobile_number?: string;
        };
    };
}

export interface LoginResponse {
    message: string;
    user: {
        id: string;
        email: string;
        metadata?: {
            username?: string;
            mobile_number?: string;
        };
    };
    session: {
        access_token: string;
        refresh_token: string;
    };
}

export const authAPI = {
    async signInWithGoogle() {
        // Dynamic import to avoid issues if firebase isn't fully installed yet during hot reload
        const { auth, googleProvider } = await import('../config/firebase');
        const { signInWithPopup } = await import('firebase/auth');
        try {
            const result = await signInWithPopup(auth, googleProvider);
            return result.user;
        } catch (error) {
            console.error("Google Sign In Error", error);
            throw error;
        }
    },

    async sendLoginLink(email: string) {
        const { auth } = await import('../config/firebase');
        const { sendSignInLinkToEmail } = await import('firebase/auth');

        const actionCodeSettings = {
            // URL you want to redirect back to. The domain (localhost) for this URL must be in the authorized domains list in the Firebase Console.
            url: window.location.origin + '/login?finishSignUp=true',
            // This must be true.
            handleCodeInApp: true,
        };

        try {
            await sendSignInLinkToEmail(auth, email, actionCodeSettings);
            // Save the email locally so you don't need to ask the user for it again
            // if they open the link on the same device.
            window.localStorage.setItem('emailForSignIn', email);
            return true;
        } catch (error) {
            console.error("Send Link Error", error);
            throw error;
        }
    },

    async completeLoginWithLink(email: string, windowUrl: string) {
        const { auth } = await import('../config/firebase');
        const { isSignInWithEmailLink, signInWithEmailLink } = await import('firebase/auth');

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
    },

    async logout() {
        const { auth } = await import('../config/firebase');
        return auth.signOut();
    }
};

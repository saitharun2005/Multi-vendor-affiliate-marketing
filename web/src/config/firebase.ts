import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyAHw_D8H0SRPSPMJjBvWhJ7yWZOuktJj3A",
    authDomain: "dealdrop-92ab1.firebaseapp.com",
    projectId: "dealdrop-92ab1",
    storageBucket: "dealdrop-92ab1.firebasestorage.app",
    messagingSenderId: "798358923732",
    appId: "1:798358923732:web:106f5af031d3ff68a9ce41",
    measurementId: "G-F7V04JMXZJ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

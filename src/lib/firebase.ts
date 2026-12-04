import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyAyc4yg7vJINZWEjxBe5DyRK8mjfiI8ZI4",
  authDomain: "checkproducao-63b89.firebaseapp.com",
  projectId: "checkproducao-63b89",
  storageBucket: "checkproducao-63b89.firebasestorage.app",
  messagingSenderId: "679042739595",
  appId: "1:679042739595:web:2d9129e92182110449138e",
} as const;

export const EMAIL_GERENCIAL_PADRAO = "j_rsilva@hotmail.com";
export const NOME_GERENCIAL_PADRAO = "Jan Ribeiro";

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!appInstance) {
    appInstance = getApps()[0] ?? initializeApp(firebaseConfig);
  }
  return appInstance;
}

export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    authInstance = getAuth(getFirebaseApp());
  }
  return authInstance;
}

export function getFirebaseDb(): Firestore {
  if (!dbInstance) {
    dbInstance = getFirestore(getFirebaseApp());
  }
  return dbInstance;
}
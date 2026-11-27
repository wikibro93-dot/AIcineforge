'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  User as FirebaseUser,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { initializeUser, getUserProfile } from '@/lib/services';
import { User } from '@/types';

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let userUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (userUnsubscribe) {
        userUnsubscribe();
        userUnsubscribe = null;
      }

      if (fbUser) {
        try {
          const profile = await getUserProfile(fbUser.uid);

          if (!profile) {
            await initializeUser(fbUser.uid, fbUser.email || '', fbUser.displayName || '');
          }

          const { onSnapshot, doc, updateDoc } = await import('firebase/firestore');

          userUnsubscribe = onSnapshot(
            doc(db, 'users', fbUser.uid),
            async (docSnapshot) => {
              if (docSnapshot.exists()) {
                const data = docSnapshot.data();
                if (fbUser.email === 'waqasali5991@gmail.com' && data.role !== 'admin') {
                  try {
                    await updateDoc(doc(db, 'users', fbUser.uid), { role: 'admin' });
                  } catch {
                    // Rules check admin email automatically
                  }
                }
                setUser({ id: docSnapshot.id, ...data } as User);
              }
              setLoading(false);
            },
            (err) => {
              handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
            }
          );
        } catch (err) {
          console.error('Auth profile sync error:', err);
          setLoading(false);
        }
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      authUnsubscribe();
      if (userUnsubscribe) userUnsubscribe();
    };
  }, []);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Sign in error:', error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, firebaseUser, loading, signIn, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within a FirebaseProvider');
  }
  return context;
}

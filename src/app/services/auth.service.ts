import { Injectable, signal, inject } from '@angular/core';
import {
  Auth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  signOut,
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
} from '@angular/fire/auth';
import { Router } from '@angular/router';
import { NotificationService } from './notification.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private router = inject(Router);
  private notification = inject(NotificationService);

  user = signal<User | null>(null);
  loading = signal<boolean>(false);
  initialized = signal<boolean>(false);

  constructor() {
    // Track auth state
    this.auth.onAuthStateChanged((u) => {
      this.user.set(u);
      this.initialized.set(true);
    });
    // Set persistence
    setPersistence(this.auth, browserLocalPersistence);
  }

  async loginWithGoogle(): Promise<void> {
    this.loading.set(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('profile');
      provider.addScope('email');
      await signInWithPopup(this.auth, provider);
      this.notification.success('Welcome! Successfully signed in with Google.');
      this.setIsLoggedi(true);
      this.router.navigate(['/']);
    } catch (error: any) {
      if (error.code !== 'auth/popup-closed-by-user') {
        this.notification.error(this.getErrorMessage(error.code));
      }
      throw error;
    } finally {
      this.loading.set(false);
    }
  }

  async loginWithFacebook(): Promise<void> {
    this.loading.set(true);
    try {
      const provider = new FacebookAuthProvider();
      await signInWithPopup(this.auth, provider);
      this.notification.success('Welcome! Successfully signed in with Facebook.');
      this.setIsLoggedi(true);
      this.router.navigate(['/']);
    } catch (error: any) {
      if (error.code !== 'auth/popup-closed-by-user') {
        this.notification.error(this.getErrorMessage(error.code));
      }
      throw error;
    } finally {
      this.loading.set(false);
    }
  }

  async loginWithEmail(email: string, password: string): Promise<void> {
    this.loading.set(true);
    try {
      await signInWithEmailAndPassword(this.auth, email, password);
      this.notification.success('Welcome back! You are now logged in.');
      this.setIsLoggedi(true);
      this.router.navigate(['/']);
    } catch (error: any) {
      this.notification.error(this.getErrorMessage(error.code));
      throw error;
    } finally {
      this.loading.set(false);
    }
  }

  async signupWithEmail(email: string, password: string, displayName: string): Promise<void> {
    this.loading.set(true);
    try {
      const credential = await createUserWithEmailAndPassword(this.auth, email, password);
      await updateProfile(credential.user, { displayName });
      this.user.set(this.auth.currentUser);
      this.notification.success(`Welcome ${displayName}! Your account has been created.`);
      this.setIsLoggedi(true);
      this.router.navigate(['/']);
    } catch (error: any) {
      this.notification.error(this.getErrorMessage(error.code));
      throw error;
    } finally {
      this.loading.set(false);
    }
  }

  async logout(): Promise<void> {
    this.loading.set(true);
    try {
      await signOut(this.auth);
      this.notification.info('You have been logged out.');
      this.setIsLoggedi(false);
      this.router.navigate(['/login']);
    } catch (error: any) {
      this.notification.error(this.getErrorMessage(error.code));
      throw error;
    } finally {
      this.loading.set(false);
    }
  }

  private getErrorMessage(errorCode: string): string {
    const errorMessages: { [key: string]: string } = {
      'auth/email-already-in-use': 'Email is already in use',
      'auth/invalid-email': 'Invalid email address',
      'auth/weak-password': 'Password is too weak (at least 6 characters)',
      'auth/user-not-found': 'Email not found',
      'auth/wrong-password': 'Incorrect password',
      'auth/user-disabled': 'User account is disabled',
      'auth/too-many-requests': 'Too many login attempts. Try again later.',
      'auth/operation-not-allowed': 'This operation is not allowed',
      'auth/account-exists-with-different-credential': 'Account exists with different credentials',
      'auth/popup-closed-by-user': 'Sign-in was cancelled',
      'auth/popup-blocked': 'Sign-in popup was blocked by your browser',
    };

    return errorMessages[errorCode] || 'Authentication failed. Please try again.';
  }

  private setIsLoggedi(isLoggedIn: boolean): void {
    localStorage.setItem('isLoggedIn', isLoggedIn ? 'true' : 'false');
  }

  public isLoggedIn(): boolean {
    return localStorage.getItem('isLoggedIn') === 'true';
  }
}

import { 
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  GoogleAuthProvider
} from 'firebase/auth';
import { UserInterface, UserDocument, AuthResponse } from '@/types/user';
import { auth } from '@/configs/firebase/config';

const googleProvider = new GoogleAuthProvider();

export class AuthService {
  static async signIn(email: string, password: string): Promise<AuthResponse> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return {
        success: true,
        user: this.formatFirebaseUser(userCredential.user)
      };
    } catch (error: any) {
      console.error('Erreur lors de la connexion:', error);
      return {
        success: false,
        error: this.getAuthErrorMessage(error.code)
      };
    }
  }

  // Connexion avec Google
  static async signInWithGoogle(): Promise<AuthResponse> {
    try {
      const userCredential = await signInWithPopup(auth, googleProvider);
      return {
        success: true,
        user: this.formatFirebaseUser(userCredential.user)
      };
    } catch (error: any) {
      console.error('Erreur lors de la connexion Google:', error);
      return {
        success: false,
        error: this.getAuthErrorMessage(error.code)
      };
    }
  }

  // Envoyer un email de réinitialisation de mot de passe
  static async sendPasswordResetEmail(email: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { sendPasswordResetEmail: firebaseSendPasswordResetEmail } = await import('firebase/auth');
      await firebaseSendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (error: any) {
      console.error('Erreur envoi email réinitialisation:', error);
      return {
        success: false,
        error: this.getAuthErrorMessage(error.code)
      };
    }
  }
  // Confirmer la réinitialisation du mot de passe avec le code OOB
  static async confirmPasswordReset(oobCode: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { confirmPasswordReset: firebaseConfirmPasswordReset } = await import('firebase/auth');
      await firebaseConfirmPasswordReset(auth, oobCode, newPassword);
      return { success: true };
    } catch (error: any) {
      console.error('Erreur confirmation réinitialisation:', error);
      return {
        success: false,
        error: this.getAuthErrorMessage(error.code)
      };
    }
  }

  // Vérifier la validité du code OOB de réinitialisation
  static async verifyPasswordResetCode(oobCode: string): Promise<{ success: boolean; email?: string; error?: string }> {
    try {
      const { verifyPasswordResetCode: firebaseVerifyPasswordResetCode } = await import('firebase/auth');
      const email = await firebaseVerifyPasswordResetCode(auth, oobCode);
      return { success: true, email };
    } catch (error: any) {
      console.error('Erreur vérification code réinitialisation:', error);
      return {
        success: false,
        error: this.getAuthErrorMessage(error.code)
      };
    }
  }

  // Déconnexion
  static async signOut(): Promise<{ success: boolean; error?: string }> {
    try {
      await signOut(auth);
      return { success: true };
    } catch (error: any) {
      console.error('Erreur lors de la déconnexion:', error);
      return {
        success: false,
        error: 'Erreur lors de la déconnexion'
      };
    }
  }

  // Formater l'utilisateur Firebase
  private static formatFirebaseUser(user: any): UserInterface {
    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      emailVerified: user.emailVerified,
      phoneNumber: user.phoneNumber,
      photoURL: user.photoURL,
    };
  }

  // Gestion des erreurs d'authentification
  private static getAuthErrorMessage(errorCode: string): string {
    const errorMessages: { [key: string]: string } = {
      'auth/email-already-in-use': 'Un compte avec cet email existe déjà',
      'auth/invalid-email': 'Adresse email invalide',
      'auth/operation-not-allowed': 'Opération non autorisée',
      'auth/weak-password': 'Le mot de passe est trop faible',
      'auth/user-disabled': 'Ce compte a été désactivé',
      'auth/user-not-found': 'Aucun compte trouvé avec cet email',
      'auth/wrong-password': 'Mot de passe incorrect',
      'auth/too-many-requests': 'Trop de tentatives, réessayez plus tard',
      'auth/network-request-failed': 'Erreur réseau, vérifiez votre connexion',
    };

    return errorMessages[errorCode] || 'Une erreur est survenue';
  }
}
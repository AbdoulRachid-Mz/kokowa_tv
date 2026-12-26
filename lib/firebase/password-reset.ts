import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { auth } from "@/configs/firebase/config";
import { extractFirebaseErrorCode } from "@/utils/firebase-auth-utils";
import { getFirebaseErrorMessage } from "@/utils/getFirebaseErrorMessage";

/** Change le mot de passe avec le code reçu par e-mail ; renvoie un message en français en cas de refus. */
export async function resetPassword(oobCode: string, newPassword: string): Promise<{ error?: string }> {
  try {
    await verifyPasswordResetCode(auth, oobCode);
    await confirmPasswordReset(auth, oobCode, newPassword);
    return {};
  } catch (error) {
    console.error("Réinitialisation du mot de passe refusée :", error);
    return { error: getFirebaseErrorMessage("confirmPasswordReset", extractFirebaseErrorCode(error)) };
  }
}

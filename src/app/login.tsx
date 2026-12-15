import LoginScreen from '@/screens/LoginScreen';
import { useSession } from '@/providers/session-provider';

/** Maquette page 1 — Connexion (écran de nihal, branché sur la session / API). */
export default function LoginRoute() {
  const { signIn } = useSession();
  return <LoginScreen onLoginSuccess={signIn} />;
}

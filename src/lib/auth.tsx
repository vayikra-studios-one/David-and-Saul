/** Who is playing: only whether the VAYIKRa app says they are one of its administrators. */
import { isAdmin } from '../vayikraBridge';

export function useAuth() {
  return { isAdmin: isAdmin() };
}

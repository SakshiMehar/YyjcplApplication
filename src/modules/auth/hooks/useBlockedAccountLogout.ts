import { useCallback } from 'react';
import { signOutFirebase } from '../../../services/firebase/auth';
import { clearAuthSession, markAccountBlocked } from '../../../services/secureStorage';
import { baseApi } from '../../../store/api/baseApi';
import { useAppDispatch } from '../../../store/hooks';
import { logout } from '../../../store/slices/authSlice';

/** Ends a session which an administrator has revoked. */
export function useBlockedAccountLogout(): () => Promise<void> {
  const dispatch = useAppDispatch();

  return useCallback(async () => {
    await markAccountBlocked().catch(error => {
      console.warn('[Auth] Could not save the blocked-account notice.', error);
    });
    await clearAuthSession().catch(error => {
      console.warn('[Auth] Could not clear the blocked session.', error);
    });
    await signOutFirebase().catch(error => {
      console.warn('[Auth] Could not sign out Firebase for the blocked account.', error);
    });
    dispatch(baseApi.util.resetApiState());
    dispatch(logout());
  }, [dispatch]);
}

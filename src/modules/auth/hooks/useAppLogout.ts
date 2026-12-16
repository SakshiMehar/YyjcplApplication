import { useCallback } from 'react';
import {
  clearAuthSession,
  clearFcmTokenId,
  getFcmTokenId,
} from '../../../services/secureStorage';
import { signOutFirebase } from '../../../services/firebase/auth';
import { useAppDispatch } from '../../../store/hooks';
import { baseApi } from '../../../store/api/baseApi';
import { logout } from '../../../store/slices/authSlice';
import { useDeleteFcmTokenMutation } from '../api/authApi';

export function useAppLogout(): () => Promise<void> {
  const dispatch = useAppDispatch();
  const [deleteFcmToken] = useDeleteFcmTokenMutation();

  return useCallback(async () => {
    try {
      const tokenId = await getFcmTokenId();
      if (tokenId) {
        await deleteFcmToken(tokenId).unwrap();
      }
    } catch (error) {
      console.warn('[FCM] Could not delete the device token during logout.', error);
    } finally {
      await clearFcmTokenId().catch(error => {
        console.warn('[FCM] Could not clear the saved device token ID.', error);
      });
    }

    await clearAuthSession();
    try {
      await signOutFirebase();
    } catch (error) {
      console.warn('[Auth] Could not sign out of Firebase during logout.', error);
    }
    dispatch(baseApi.util.resetApiState());
    dispatch(logout());
  }, [deleteFcmToken, dispatch]);
}

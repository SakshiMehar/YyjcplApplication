import {
  BaseQueryFn,
  createApi,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { ENV } from '../../config/env';
import { clearAuthSession, markAccountBlocked } from '../../services/secureStorage';
import { logout } from '../slices/authSlice';
import type { RootState } from '../index';
import { isAdminBlockedAccount } from '../../modules/auth/utils/accountStatus';
import { signOutFirebase } from '../../services/firebase/auth';

const PUBLIC_AUTH_ENDPOINTS = new Set([
  'passwordLogin',
  'firebaseLogin',
  'register',
  'verifyRegistrationEmail',
  'resendRegistrationEmail',
  'forgotPassword',
  'verifyOtp',
  'resendOtp',
  'resetPassword',
]);

const rawBaseQuery = fetchBaseQuery({
  baseUrl: ENV.API_BASE_URL,
  timeout: ENV.REQUEST_TIMEOUT_MS,
  prepareHeaders: (headers, { getState, endpoint }) => {
    // Public auth calls must not inherit a token from a previous session or a
    // different backend environment. Invalid stale JWTs can be rejected by a
    // server filter before the public login/register handler is reached.
    if (PUBLIC_AUTH_ENDPOINTS.has(endpoint)) {
      headers.delete('Authorization');
      return headers;
    }

    const token = (getState() as RootState).auth.token;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithAuth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  const accountBlocked = result.error && isAdminBlockedAccount(result.error.data);
  if (result.error?.status === 401 || accountBlocked) {
    if (accountBlocked) {
      await markAccountBlocked().catch(error => {
        console.warn('[Auth] Could not save the blocked-account notice.', error);
      });
      await signOutFirebase().catch(error => {
        console.warn('[Auth] Could not sign out Firebase for the blocked account.', error);
      });
    }
    try {
      await clearAuthSession();
    } catch (error) {
      console.warn('[Auth] Could not clear the expired session.', error);
    }
    api.dispatch(logout());
  }
  return result;
};

/**
 * Single RTK Query API. Feature modules add endpoints with
 * `baseApi.injectEndpoints(...)` (see src/modules/<feature>/api).
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithAuth,
  tagTypes: [
    'Me',
    'CandidateProfile',
    'Resume',
    'Certification',
    'Project',
    'BlockedCompany',
    'BlockedCandidate',
    'Company',
    'RecruiterVerificationDocuments',
    'Job',
    'SavedJob',
    'MyJobs',
    'Application',
    'Candidate',
    'Shortlist',
    'Interview',
    'Notification',
    'Complaint',
    'Subscription',
  ],
  endpoints: () => ({}),
});

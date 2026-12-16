import { createNavigationContainerRef, ParamListBase } from '@react-navigation/native';
import { UserRole } from '../constants/roles';

/** A single navigation entry point for notification taps outside screen components. */
export const navigationRef = createNavigationContainerRef<ParamListBase>();

type NotificationData = Record<string, string>;
let pendingNotification: { data: NotificationData; role: UserRole } | undefined;

export function navigateForNotification(data: NotificationData, role: UserRole): void {
  if (!navigationRef.isReady()) {
    pendingNotification = { data, role };
    return;
  }

  const applicationId = data.applicationId;
  const jobId = data.jobId;
  const type = data.type?.toUpperCase();

  if (role === 'CANDIDATE') {
    if (applicationId) {
      navigationRef.navigate('ApplicationTracker', { applicationId });
      return;
    }
    if (type === 'INTERVIEW' || data.status === 'INTERVIEW_SCHEDULED') {
      navigationRef.navigate('CandidateTabs', { screen: 'CandidateInterviews' });
      return;
    }
    if (jobId) {
      navigationRef.navigate('CandidateTabs', { screen: 'JobSearch' });
      return;
    }
  }

  if (role === 'RECRUITER' && (applicationId || jobId)) {
    navigationRef.navigate(
      'RecruiterTabs',
      { screen: 'Applications', params: jobId ? { jobId } : undefined },
    );
    return;
  }

  navigationRef.navigate('Notifications');
}

/** Call once the root navigation tree has mounted to handle a cold-start tap. */
export function flushPendingNotificationNavigation(): void {
  const pending = pendingNotification;
  pendingNotification = undefined;
  if (pending) {
    navigateForNotification(pending.data, pending.role);
  }
}

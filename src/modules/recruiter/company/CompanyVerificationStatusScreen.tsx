import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, CheckCircle2, Circle, Clock3, Info, ShieldCheck } from 'lucide-react-native';
import { AppButton, AppText, Card } from '../../../components/common';
import ScreenLayout from '../../../layout/ScreenLayout';
import { RecruiterScreenProps } from '../../../navigation/types';
import {
  useGetRecruiterProfileQuery,
  useGetRecruiterVerificationDocumentsQuery,
} from '../api/recruiterApi';
import { colors, radius, scale, spacing, vs } from '../../../theme';

function StatusStep({
  title,
  description,
  state,
  last = false,
}: {
  title: string;
  description: string;
  state: 'complete' | 'pending';
  last?: boolean;
}) {
  const complete = state === 'complete';
  return (
    <View style={styles.step}>
      <View style={styles.stepRail}>
        <View style={[styles.stepMarker, complete ? styles.stepMarkerComplete : styles.stepMarkerPending]}>
          {complete ? (
            <Check size={scale(13)} color={colors.background} strokeWidth={3} />
          ) : (
            <Circle size={scale(12)} color={colors.primary} fill={colors.background} />
          )}
        </View>
        {!last ? <View style={[styles.stepLine, complete && styles.stepLineComplete]} /> : null}
      </View>
      <View style={styles.stepCopy}>
        <AppText variant="bodyBold">{title}</AppText>
        <AppText variant="caption" color="textSecondary" style={styles.stepDescription}>
          {description}
        </AppText>
      </View>
    </View>
  );
}

export default function CompanyVerificationStatusScreen({
  navigation,
}: RecruiterScreenProps<'CompanyVerificationStatus'>) {
  const { data: profile } = useGetRecruiterProfileQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: documents } = useGetRecruiterVerificationDocumentsQuery(undefined, { refetchOnMountOrArgChange: true });
  const reviewStatus = profile?.reviewStatus?.trim().toUpperCase();
  const verified = profile?.verified === true;
  // The document endpoint is the source of truth when available. A review status
  // alone must never imply that the recruiter uploaded the required documents.
  const documentsSubmitted = documents
    ? documents.length === 4 && documents.every(document => document.uploaded)
    : profile?.verificationComplete === true;
  const submissionComplete = documentsSubmitted || verified;
  const rejected = submissionComplete && reviewStatus === 'REJECTED';
  const underReview =
    submissionComplete && ['PENDING', 'UNDER_REVIEW', 'IN_REVIEW', 'SUBMITTED'].includes(reviewStatus ?? '');
  const title = verified
    ? 'Company verified'
    : rejected
      ? 'Verification needs changes'
      : underReview
        ? 'Under review'
        : submissionComplete
          ? 'Documents submitted'
          : 'Verification not submitted';
  const subtitle = verified
    ? 'Your company has been verified. Your verified status is now active.'
    : rejected
      ? 'Your verification was not approved. Please contact support for the required next steps.'
      : underReview
        ? 'Your company documents are being reviewed by the verification team.'
        : documentsSubmitted
          ? 'Your required company documents are uploaded. The verification team can now review them.'
          : 'Upload all four required company documents to start verification.';

  return (
    <ScreenLayout
      title="Verification Status"
      showBack
      scroll
      padded
      footer={
        <AppButton
          title="Back to profile"
          onPress={() => navigation.navigate('RecruiterTabs', { screen: 'CompanyProfile' })}
        />
      }>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <ShieldCheck size={scale(54)} color={colors.primary} strokeWidth={1.7} />
          <View style={styles.clockBadge}>
            <Clock3 size={scale(20)} color={colors.primary} />
          </View>
        </View>
        <AppText variant="h1" style={styles.title}>{title}</AppText>
        <AppText color="textSecondary" align="center" style={styles.subtitle}>
          {subtitle}
        </AppText>
      </View>

      <Card style={styles.timelineCard}>
        <StatusStep
          title="Documents uploaded"
        description={submissionComplete ? 'All four required company documents are on file.' : 'Upload all four required company documents.'}
        state={submissionComplete ? 'complete' : 'pending'}
        />
        <StatusStep
        title={verified || rejected ? 'Review complete' : underReview ? 'In review' : submissionComplete ? 'Review pending' : 'Review not started'}
        description={verified ? 'The verification team approved your company.' : rejected ? 'The verification team requires changes.' : underReview ? 'The verification team is reviewing your documents.' : submissionComplete ? 'The verification team has not returned a review status yet.' : 'Upload all four required documents before review can begin.'}
          state={verified || rejected || underReview ? 'complete' : 'pending'}
        />
        <StatusStep
          title="Decision"
          description={verified ? 'Your company is verified.' : rejected ? 'Your company was not approved.' : 'Your verification result will appear here when available.'}
          state={verified || rejected ? 'complete' : 'pending'}
          last
        />
      </Card>

      <View style={styles.notice}>
        <Info size={scale(21)} color={colors.textSecondary} />
          <AppText variant="caption" color="textSecondary" style={styles.noticeText}>
          You can check back here for updates. The app shows the latest verification status from your profile.
        </AppText>
      </View>

      {submissionComplete && (
        <View style={styles.successMark}>
          <CheckCircle2 size={scale(18)} color={colors.success} />
          <AppText variant="caption" style={styles.successText}>Submission complete</AppText>
        </View>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: vs(24), paddingBottom: vs(22) },
  heroIcon: {
    width: scale(120),
    height: scale(120),
    borderRadius: scale(60),
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  clockBadge: {
    position: 'absolute',
    right: scale(9),
    bottom: scale(12),
    width: scale(38),
    height: scale(38),
    borderRadius: scale(19),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  title: { textAlign: 'center', marginBottom: spacing.xs },
  subtitle: { lineHeight: 22, maxWidth: scale(330) },
  timelineCard: { paddingVertical: spacing.lg, borderRadius: radius.lg },
  step: { flexDirection: 'row', minHeight: vs(76) },
  stepRail: { width: scale(30), alignItems: 'center' },
  stepMarker: {
    width: scale(25),
    height: scale(25),
    borderRadius: scale(13),
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  stepMarkerComplete: { backgroundColor: colors.success },
  stepMarkerPending: { backgroundColor: colors.background, borderWidth: 2, borderColor: colors.primary },
  stepLine: { width: 2, flex: 1, backgroundColor: '#D8D5D3', marginVertical: vs(3) },
  stepLineComplete: { backgroundColor: colors.success },
  stepCopy: { flex: 1, paddingLeft: spacing.sm, paddingBottom: spacing.md },
  stepDescription: { marginTop: vs(3), lineHeight: 19 },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  noticeText: { flex: 1, lineHeight: 19 },
  successMark: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginBottom: spacing.md },
  successText: { color: colors.success, fontWeight: '700' },
});

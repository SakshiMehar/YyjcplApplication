import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CheckCircle2, FileText, Headset, Info, Layers3, Mail, ShieldCheck } from 'lucide-react-native';
import { AppButton, AppText } from '../../../components/common';
import InteractivePressable from '../../../components/common/InteractivePressable';
import ScreenLayout from '../../../layout/ScreenLayout';
import { RecruiterScreenProps } from '../../../navigation/types';
import { useAppSelector } from '../../../store/hooks';
import { colors, radius, scale, spacing, vs } from '../../../theme';
import {
  useGetRecruiterProfileQuery,
  useGetRecruiterVerificationDocumentsQuery,
} from '../api/recruiterApi';

type StatusName = 'Verified' | 'Under review' | 'Not verified' | 'Rejected';

function statusTone(status: StatusName) {
  switch (status) {
    case 'Verified': return { foreground: colors.success, background: '#EAF7EE' };
    case 'Under review': return { foreground: colors.warning, background: '#FFF1E6' };
    case 'Rejected': return { foreground: colors.danger, background: '#FDECEC' };
    default: return { foreground: colors.textSecondary, background: '#F1F0EF' };
  }
}

function StatusBadge({ status }: { status: StatusName }) {
  const tone = statusTone(status);
  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <AppText variant="caption" style={{ color: tone.foreground, fontWeight: '700' }}>{status}</AppText>
    </View>
  );
}

function VerificationRow({ icon, label, status }: { icon: React.ReactNode; label: string; status: string }) {
  const isVerified = status === 'Verified';
  return (
    <View style={styles.detailRow}>
      <View style={styles.rowIcon}>{icon}</View>
      <AppText variant="body" style={styles.rowLabel}>{label}</AppText>
      <View style={styles.rowStatus}>
        {isVerified ? <CheckCircle2 size={scale(17)} color={colors.success} /> : null}
        <AppText variant="caption" style={{ color: isVerified ? colors.success : colors.textSecondary, fontWeight: '600' }}>{status}</AppText>
      </View>
    </View>
  );
}

export default function CompanyVerificationStatusScreen({
  navigation,
}: RecruiterScreenProps<'CompanyVerificationStatus'>) {
  const { data: profile } = useGetRecruiterProfileQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: documents } = useGetRecruiterVerificationDocumentsQuery(undefined, { refetchOnMountOrArgChange: true });
  const user = useAppSelector(state => state.auth.user);
  const reviewStatus = profile?.reviewStatus?.trim().toUpperCase();
  const verified = profile?.verified === true;
  const documentsComplete = documents
    ? documents.length === 4 && documents.every(document => document.uploaded)
    : profile?.verificationComplete === true;
  const rejected = !verified && documentsComplete && reviewStatus === 'REJECTED';
  const underReview = !verified && documentsComplete && ['PENDING', 'UNDER_REVIEW', 'IN_REVIEW', 'SUBMITTED'].includes(reviewStatus ?? '');
  const status: StatusName = verified ? 'Verified' : rejected ? 'Rejected' : underReview ? 'Under review' : 'Not verified';
  const uploadedCount = documents?.filter(document => document.uploaded).length ?? (profile?.verificationComplete ? 4 : 0);
  const tone = statusTone(status);

  const primaryAction = () => {
    if (status === 'Verified') {
      navigation.navigate('RaiseComplaint');
    } else if (documentsComplete) {
      navigation.navigate('RecruiterVerificationDocuments');
    } else {
      navigation.navigate('CompanyVerificationInfo');
    }
  };
  const actionTitle = status === 'Verified'
    ? 'Contact support'
    : status === 'Under review'
      ? 'View submitted documents'
      : status === 'Rejected'
        ? 'Update documents'
        : 'Start verification';
  const summary = status === 'Verified'
    ? 'Your verification review is complete.'
    : status === 'Under review'
      ? 'Your company documents are being reviewed.'
      : status === 'Rejected'
        ? 'The admin review requires changes to your verification documents.'
        : documentsComplete
          ? 'Your documents are uploaded and waiting for the admin review.'
          : 'Upload the required business documents to request company verification.';

  return (
    <ScreenLayout
      title="Company verification"
      showBack
      scroll
      padded
      footer={status !== 'Verified' ? <AppButton title={actionTitle} onPress={primaryAction} /> : undefined}>
      <View style={[styles.statusBanner, { borderColor: tone.foreground, backgroundColor: tone.background }]}>
        <ShieldCheck size={scale(38)} color={tone.foreground} strokeWidth={1.8} />
        <View style={styles.bannerDivider} />
        <View style={styles.bannerText}>
          <AppText variant="h3" style={{ color: tone.foreground }}>
            {status === 'Verified' ? 'Company verified' : status}
          </AppText>
          <AppText variant="body" color="textSecondary">{summary}</AppText>
        </View>
      </View>

      <AppText variant="h3" style={styles.sectionTitle}>Verification details</AppText>
      <View style={styles.rows}>
        <VerificationRow
          icon={<FileText size={scale(20)} color={colors.text} />}
          label="Company identity"
          status={status === 'Verified' ? 'Verified' : profile?.companyName?.trim() ? 'Submitted' : 'Not provided'}
        />
        <VerificationRow
          icon={<Layers3 size={scale(20)} color={colors.text} />}
          label="Business documents"
          status={status === 'Verified' ? 'Verified' : status === 'Rejected' ? 'Rejected' : `${uploadedCount} of 4 uploaded`}
        />
      </View>

      <AppText variant="h3" style={[styles.sectionTitle, styles.contactTitle]}>Contact verification</AppText>
      <View style={styles.rows}>
        <VerificationRow
          icon={<Mail size={scale(20)} color={colors.text} />}
          label={user?.email || 'Registered email'}
          status={user?.emailVerified ? 'Verified' : 'Not verified'}
        />
      </View>

      <View style={styles.notice}>
        <Info size={scale(19)} color={colors.textSecondary} />
        <AppText variant="caption" color="textSecondary" style={styles.noticeText}>
          Verification status is updated from the recruiter profile after an admin reviews your submission.
        </AppText>
      </View>

      <View style={styles.supportBlock}>
        <Headset size={scale(20)} color={colors.primary} />
        <AppText variant="caption" color="textSecondary" style={styles.supportText}>
          Need help with your company verification?
        </AppText>
        <InteractivePressable
          onPress={() => navigation.navigate('RaiseComplaint')}
          accessibilityRole="button"
          accessibilityLabel="Contact company support"
          style={({ pressed }) => [styles.supportButton, pressed && styles.supportButtonPressed]}>
          <Headset size={scale(16)} color={colors.primaryDark} />
          <AppText variant="caption" style={styles.supportButtonText}>Contact support</AppText>
        </InteractivePressable>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  statusBanner: {
    minHeight: vs(92), flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    padding: spacing.md, borderWidth: 1, borderRadius: radius.md,
  },
  bannerDivider: { alignSelf: 'stretch', width: 1, backgroundColor: colors.primarySoft },
  bannerText: { flex: 1, gap: vs(3) },
  sectionTitle: { marginTop: spacing.xl, marginBottom: spacing.sm },
  rows: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  detailRow: {
    minHeight: vs(50), flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  rowIcon: { width: scale(28), alignItems: 'flex-start' },
  rowLabel: { flex: 1 },
  rowStatus: { flexDirection: 'row', alignItems: 'center', gap: scale(5) },
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: vs(4) },
  contactTitle: { marginTop: spacing.xl },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginTop: spacing.xl },
  noticeText: { flex: 1, lineHeight: vs(19) },
  supportBlock: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg },
  supportText: { flex: 1, minWidth: scale(145) },
  supportButton: {
    minHeight: vs(40), flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: scale(6), paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.primary,
    borderRadius: radius.md, backgroundColor: colors.background,
  },
  supportButtonPressed: { opacity: 0.72 },
  supportButtonText: { color: colors.primaryDark, fontWeight: '700' },
});

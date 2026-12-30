import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  CreditCard,
  LogOut,
  Pencil,
  Settings,
  ShieldCheck,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../../components/common';
import InteractivePressable from '../../../components/common/InteractivePressable';
import { RecruiterStackParamList } from '../../../navigation/types';
import { useAppLogout } from '../../auth/hooks/useAppLogout';
import { useAppSelector } from '../../../store/hooks';
import { colors, font, radius, scale, spacing, vs } from '../../../theme';
import { useThemeMode } from '../../../theme/ThemeMode';
import {
  getProfilePictureHeaders,
  resolveProfilePictureUrl,
} from '../../candidate/utils/resume';
import {
  useGetRecruiterProfileQuery,
  useGetRecruiterVerificationDocumentsQuery,
  useGetJobsCountQuery,
  useGetApplicationsCountQuery,
  useGetShortlistedCountQuery,
} from '../api/recruiterApi';

type Nav = NativeStackNavigationProp<RecruiterStackParamList>;

function Metric({ value, label }: { value?: number; label: string }) {
  const { palette } = useThemeMode();
  return (
    <View style={styles.metric}>
      <AppText style={[styles.metricValue, { color: palette.text }]}>{value ?? '–'}</AppText>
      <AppText variant="caption" color="textSecondary" style={styles.metricLabel}>
        {label}
      </AppText>
    </View>
  );
}

function verificationStatusColor(status: string) {
  if (status === 'Verified') return colors.success;
  if (status === 'Under review') return colors.warning;
  if (status === 'Rejected') return colors.danger;
  return colors.textSecondary;
}

function verificationBadgeStyle(status: string) {
  if (status === 'Verified') return styles.verificationBadgeVerified;
  if (status === 'Under review') return styles.verificationBadgeReview;
  if (status === 'Rejected') return styles.verificationBadgeRejected;
  return styles.verificationBadgeUnverified;
}

function StatusPill({ status }: { status: string }) {
  return (
    <View style={[styles.statusPill, verificationBadgeStyle(status)]}>
      <AppText variant="caption" style={[styles.statusPillText, { color: verificationStatusColor(status) }]}>
        {status}
      </AppText>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  accessory,
  destructive = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  accessory?: React.ReactNode;
  destructive?: boolean;
}) {
  const { palette } = useThemeMode();
  return (
    <InteractivePressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, pressed && styles.menuRowPressed]}
      accessibilityRole="button">
      <View style={styles.menuIcon}>{icon}</View>
      <AppText variant="body" style={[styles.menuLabel, { color: destructive ? colors.danger : palette.text }]}>
        {label}
      </AppText>
      {accessory}
      <ChevronRight size={scale(18)} color={destructive ? colors.danger : palette.textSecondary} />
    </InteractivePressable>
  );
}

export default function CompanyProfileScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const logout = useAppLogout();
  const { palette } = useThemeMode();
  const token = useAppSelector(state => state.auth.token);
  const { data: company, isLoading, isError, refetch } = useGetRecruiterProfileQuery();
  const { data: verificationDocuments, refetch: refetchVerificationDocuments } =
    useGetRecruiterVerificationDocumentsQuery();
  const { data: totalJobs } = useGetJobsCountQuery();
  const { data: appsCount } = useGetApplicationsCountQuery();
  const { data: shortlistedCount } = useGetShortlistedCountQuery();
  const profilePictureUri = company?.profilePictureUrl
    ? resolveProfilePictureUrl(company.profilePictureUrl)
    : undefined;
  const profilePictureHeaders = getProfilePictureHeaders(company?.profilePictureUrl, token);
  const [profilePictureFailed, setProfilePictureFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refetch();
      refetchVerificationDocuments();
    }, [refetch, refetchVerificationDocuments]),
  );

  useEffect(() => {
    setProfilePictureFailed(false);
  }, [profilePictureUri]);

  const profileFields = [
    company?.companyName,
    company?.companyIndustry,
    company?.companyWebsite,
    company?.companyLocation,
  ];
  const profileCompleteness = Math.round(
    (profileFields.filter(value => Boolean(value?.trim())).length / profileFields.length) * 100,
  );
  const isCompanyVerified = company?.verified === true;
  const reviewStatus = company?.reviewStatus?.trim().toUpperCase();
  const documentsComplete = verificationDocuments
    ? verificationDocuments.length === 4 && verificationDocuments.every(document => document.uploaded)
    : company?.verificationComplete === true;
  const isVerificationUnderReview =
    !isCompanyVerified &&
    documentsComplete &&
    ['PENDING', 'UNDER_REVIEW', 'IN_REVIEW', 'SUBMITTED'].includes(reviewStatus ?? '');
  const isVerificationRejected = !isCompanyVerified && reviewStatus === 'REJECTED';
  const verificationLabel = isCompanyVerified
    ? 'Verified'
    : isVerificationRejected
      ? 'Rejected'
      : isVerificationUnderReview
        ? 'Under review'
        : 'Not verified';

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + vs(8) }]}>
        <View style={styles.brandHeader}>
          <View>
            <AppText style={styles.brandName}>
              YYJCPL <AppText style={styles.brandAccent}>Jobs</AppText>
            </AppText>
            <AppText variant="caption" color="textSecondary">Recruiter</AppText>
          </View>
          <InteractivePressable
            onPress={() => navigation.navigate('Notifications')}
            style={styles.bellButton}
            accessibilityRole="button"
            accessibilityLabel="Notifications">
            <Bell size={scale(22)} color={palette.text} />
          </InteractivePressable>
        </View>

        <View style={styles.companySummary}>
          <View style={styles.companyAvatar}>
            {profilePictureUri && !profilePictureFailed ? (
              <Image
                source={{
                  uri: profilePictureUri,
                  headers: profilePictureHeaders,
                }}
                style={styles.companyAvatarImage}
                resizeMode="cover"
                onError={() => setProfilePictureFailed(true)}
              />
            ) : (
              <AppText style={styles.companyAvatarLetter}>
                {company?.companyName?.trim().charAt(0).toUpperCase() || 'Y'}
              </AppText>
            )}
          </View>
          <View style={styles.companyCopy}>
            {isLoading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <AppText variant="h3" numberOfLines={1}>
                {company?.companyName ?? (isError ? 'Company profile' : 'Your Company')}
              </AppText>
            )}
            <AppText variant="caption" color="textSecondary" numberOfLines={1}>
              {[company?.companyIndustry, company?.companyLocation].filter(Boolean).join(' · ') || 'Add your company details'}
            </AppText>
            <View style={[styles.verificationBadge, verificationBadgeStyle(verificationLabel)]}>
              {isCompanyVerified ? <CheckCircle2 size={scale(14)} color={colors.success} /> : <ShieldCheck size={scale(14)} color={verificationStatusColor(verificationLabel)} />}
              <AppText
                variant="caption"
                style={[styles.verificationBadgeText, { color: verificationStatusColor(verificationLabel) }]}>
                {verificationLabel}
              </AppText>
            </View>
          </View>
          <InteractivePressable
            onPress={() => navigation.navigate('EditCompany')}
            style={styles.editProfileButton}
            accessibilityRole="button">
            <Pencil size={scale(13)} color={colors.primary} />
            <AppText variant="caption" style={styles.editProfileText}>Edit Profile</AppText>
          </InteractivePressable>
        </View>

        <View style={styles.metricsRow}>
          <Metric value={totalJobs} label="Jobs" />
          <View style={styles.metricDivider} />
          <Metric value={appsCount} label="Applications" />
          <View style={styles.metricDivider} />
          <Metric value={shortlistedCount} label="Shortlisted" />
        </View>

        <View style={styles.completenessSection}>
          <View style={styles.completenessHeader}>
            <AppText variant="bodyBold">Profile completeness</AppText>
            <AppText variant="bodyBold">{profileCompleteness}%</AppText>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${profileCompleteness}%` }]} />
          </View>
        </View>

        <AppText variant="caption" color="textSecondary" style={styles.sectionLabel}>Company</AppText>
        <View style={styles.menuList}>
          <MenuRow
            icon={<Building2 size={scale(20)} color={palette.text} />}
            label="Company information"
            onPress={() => navigation.navigate('CompanyInformation')}
          />
          <MenuRow
            icon={<ShieldCheck size={scale(20)} color={palette.text} />}
            label="Company verification"
            accessory={<StatusPill status={verificationLabel} />}
            onPress={() => navigation.navigate('CompanyVerificationStatus')}
          />
          <MenuRow
            icon={<CreditCard size={scale(20)} color={palette.text} />}
            label="Subscription plans"
            onPress={() => navigation.navigate('Subscription')}
          />
        </View>

        <AppText variant="caption" color="textSecondary" style={[styles.sectionLabel, styles.preferenceHeading]}>Preferences & support</AppText>
        <View style={styles.menuList}>
          <MenuRow
            icon={<Bell size={scale(20)} color={palette.text} />}
            label="Notifications"
            onPress={() => navigation.navigate('Notifications')}
          />
          <MenuRow
            icon={<Settings size={scale(20)} color={palette.text} />}
            label="Settings"
            onPress={() => navigation.navigate('Settings')}
          />
          <MenuRow
            icon={<CircleHelp size={scale(20)} color={palette.text} />}
            label="Help & support"
            onPress={() => navigation.navigate('RaiseComplaint')}
          />
          <MenuRow
            icon={<LogOut size={scale(20)} color={palette.text} />}
            label="Logout"
            onPress={handleLogout}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: vs(22) },
  brandHeader: {
    minHeight: vs(58),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  brandName: { fontSize: font(20), fontWeight: '800' },
  brandAccent: { color: colors.primary },
  bellButton: { width: scale(42), height: scale(42), alignItems: 'center', justifyContent: 'center' },
  companySummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  companyAvatar: {
    width: scale(68),
    height: scale(68),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#F5E5D8',
    backgroundColor: '#FFF7F0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  companyAvatarImage: { width: '100%', height: '100%' },
  companyAvatarLetter: { color: colors.primary, fontSize: font(38), fontWeight: '800' },
  companyCopy: { flex: 1, minWidth: 0, gap: vs(3) },
  verificationBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(4),
    paddingHorizontal: spacing.sm,
    paddingVertical: vs(3),
    marginTop: vs(2),
    borderRadius: radius.md,
    backgroundColor: '#F3F0EE',
  },
  verificationBadgeVerified: { backgroundColor: '#EAF7EE' },
  verificationBadgeReview: { backgroundColor: '#FFF1E6' },
  verificationBadgeUnverified: { backgroundColor: '#F3F0EE' },
  verificationBadgeRejected: { backgroundColor: '#FDECEC' },
  verificationBadgeText: { color: colors.text, fontWeight: '600' },
  verificationBadgeTextVerified: { color: colors.success },
  editProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(5),
    paddingHorizontal: spacing.sm,
    paddingVertical: vs(9),
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
  },
  editProfileText: { color: colors.primary, fontWeight: '700' },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: vs(72),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  metric: { flex: 1, alignItems: 'center', gap: vs(2) },
  metricValue: { fontSize: font(22), fontWeight: '800' },
  metricLabel: { textAlign: 'center' },
  metricDivider: { width: StyleSheet.hairlineWidth, height: vs(42), backgroundColor: colors.border },
  completenessSection: { paddingTop: spacing.md, paddingBottom: spacing.lg },
  completenessHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  progressTrack: { height: vs(9), backgroundColor: '#E9E7E7', borderRadius: radius.pill, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.pill },
  sectionLabel: { fontWeight: '700', marginBottom: vs(3), marginLeft: spacing.xs },
  preferenceHeading: { marginTop: spacing.lg },
  menuList: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  menuRow: {
    minHeight: vs(48),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuRowPressed: { opacity: 0.65 },
  menuIcon: { width: scale(28), alignItems: 'center' },
  menuLabel: { flex: 1 },
  statusPill: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: vs(3) },
  statusPillText: { fontWeight: '700' },
  destructiveLabel: { color: colors.danger },
});

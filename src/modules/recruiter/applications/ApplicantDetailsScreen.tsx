import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Pdf from 'react-native-pdf';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Award,
  BriefcaseBusiness,
  CalendarCheck,
  ChevronLeft,
  FileText,
  GraduationCap,
  Globe,
  IndianRupee,
  Languages,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react-native';
import { AppText, UserAvatar } from '../../../components/common';
import Pressable from '../../../components/common/InteractivePressable';
import { RecruiterScreenProps } from '../../../navigation/types';
import { colors, font, radius, scale, sizes, spacing, vs } from '../../../theme';
import { useAppSelector } from '../../../store/hooks';
import {
  getProfilePictureHeaders,
  resolveProfilePictureUrl,
  resolveResumeUrl,
} from '../../candidate/utils/resume';
import ApplicationActions from './ApplicationActions';
import { useGetCandidateQuery } from '../api/recruiterApi';

/* ─── Status badge ───────────────────────────────────────────────────────── */
const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  APPLIED:             { bg: '#DBEAFE', text: '#1D4ED8' },
  SHORTLISTED:         { bg: '#FFF1E6', text: colors.primary },
  INTERVIEW_SCHEDULED: { bg: '#FEF9C3', text: '#92400E' },
  NEXT_ROUND:          { bg: '#CCFBF1', text: '#0F766E' },
  SELECTED:            { bg: '#DCFCE7', text: colors.success },
  NOT_SELECTED:        { bg: '#F3F4F6', text: colors.textMuted },
  PLACED:              { bg: '#DCFCE7', text: colors.success },
  REJECTED:            { bg: '#FEE2E2', text: colors.danger },
  WITHDRAWN:           { bg: '#F3F4F6', text: colors.textMuted },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_COLORS[status] ?? { bg: '#F3F4F6', text: colors.textMuted };
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <AppText variant="caption" style={[styles.badgeText, { color: s.text }]}>
        {status.replace(/_/g, ' ')}
      </AppText>
    </View>
  );
}

/* ─── Info row ───────────────────────────────────────────────────────────── */
function InfoRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onPress?: () => void;
}) {
  if (!value) return null;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={styles.infoRow}>
      <View style={styles.infoIcon}>{icon}</View>
      <View style={styles.infoText}>
        <AppText variant="caption" color="textMuted" style={styles.infoLabel}>
          {label}
        </AppText>
        <AppText
          variant="body"
          style={[styles.infoValue, onPress && styles.infoLink]}
          numberOfLines={2}>
          {value}
        </AppText>
      </View>
    </Pressable>
  );
}

function RowDivider() {
  return <View style={styles.rowDivider} />;
}

/* ─── Section title ──────────────────────────────────────────────────────── */
function SectionTitle({ label }: { label: string }) {
  return (
    <View style={styles.sectionTitleRow}>
      <View style={styles.sectionAccent} />
      <AppText variant="caption" color="textSecondary" style={styles.sectionTitleText}>
        {label.toUpperCase()}
      </AppText>
    </View>
  );
}

/* ─── Skill chip ─────────────────────────────────────────────────────────── */
function SkillChip({ label }: { label: string }) {
  return (
    <View style={styles.chip}>
      <AppText variant="caption" style={styles.chipText}>{label.trim()}</AppText>
    </View>
  );
}

/* ─── Main Screen ────────────────────────────────────────────────────────── */
export default function ApplicantDetailsScreen({
  route,
  navigation,
}: RecruiterScreenProps<'ApplicantDetails'>) {
  const { application } = route.params;
  const applicationProfile = application.jobSeekerProfile ?? {};
  const {
    data: candidateProfile,
    isFetching: isProfileFetching,
    isError: isProfileError,
  } = useGetCandidateQuery(String(application.jobSeekerId));
  const candidateExperiences = Array.isArray(candidateProfile?.experience) ? candidateProfile.experience : [];
  const candidateEducation = Array.isArray(candidateProfile?.education) ? candidateProfile.education : [];
  const candidateSkills = Array.isArray(candidateProfile?.skills) ? candidateProfile.skills : [];
  const profile = {
    ...applicationProfile,
    name: candidateProfile?.user?.name ?? applicationProfile.name,
    headline: candidateProfile?.headline ?? applicationProfile.headline,
    experience: applicationProfile.experience ?? (candidateExperiences.length
      ? `${candidateExperiences.length} role${candidateExperiences.length === 1 ? '' : 's'}`
      : undefined),
    skills: applicationProfile.skills ?? candidateSkills.join(', '),
    resumeUrl: applicationProfile.resumeUrl ?? candidateProfile?.resume?.url,
    preferredLocation: candidateProfile?.location ?? applicationProfile.preferredLocation,
    education: applicationProfile.education ?? candidateEducation
      .map(item => [item.degree, item.institution].filter(Boolean).join(' at ')).filter(Boolean).join(', '),
    expectedSalary: applicationProfile.expectedSalary ?? (candidateProfile?.expectedSalary != null
      ? String(candidateProfile.expectedSalary)
      : undefined),
    phone: applicationProfile.phone ?? candidateProfile?.user?.phone,
    email: applicationProfile.email ?? candidateProfile?.user?.email,
  };
  const insets = useSafeAreaInsets();
  const token = useAppSelector(state => state.auth.token);
  const avatarUrl = candidateProfile?.user?.avatarUrl;
  const resolvedAvatarUrl = avatarUrl ? resolveProfilePictureUrl(avatarUrl) : undefined;
  const avatarHeaders = getProfilePictureHeaders(avatarUrl, token);
  const [isResumeViewerOpen, setIsResumeViewerOpen] = React.useState(false);
  const [isResumeLoading, setIsResumeLoading] = React.useState(false);
  const [resumeError, setResumeError] = React.useState<string | null>(null);

  const name = profile?.name ?? application.applicantName ?? application.jobSeekerName ?? `Job Seeker #${application.jobSeekerId}`;
  const appliedDate = new Date(application.appliedAt).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });

  const skillList = [...new Set([
    ...candidateSkills,
    ...(profile.skills?.split(',').map(s => s.trim()).filter(Boolean) ?? []),
  ])];

  const handleResumeOpen = () => {
    if (!profile?.resumeUrl) return;
    if (!token) {
      Alert.alert('Sign in required', 'Please sign in again to view this resume.');
      return;
    }
    setResumeError(null);
    setIsResumeLoading(true);
    setIsResumeViewerOpen(true);
  };
  const resumeUrl = profile?.resumeUrl?.trim();
  const resolvedResumeUrl = resumeUrl ? resolveResumeUrl(resumeUrl) : undefined;
  const resumeSource = resolvedResumeUrl
    ? {
        uri: resolvedResumeUrl,
        cache: true,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(resolvedResumeUrl.includes('ngrok')
            ? { 'ngrok-skip-browser-warning': 'true' }
            : {}),
        },
      }
    : undefined;

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* ── Hero ── */}
        <View style={[styles.hero, { paddingTop: insets.top + vs(16) }]}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={scale(12)}
            accessibilityLabel="Go back">
            <ChevronLeft size={scale(22)} color={colors.textOnPrimary} />
          </Pressable>

          <UserAvatar name={name} uri={resolvedAvatarUrl} headers={avatarHeaders} size={scale(80)} />

          <View style={styles.nameRow}>
            <AppText variant="h2" style={styles.heroName} numberOfLines={1}>
              {name}
            </AppText>
          </View>

          {profile?.headline ? (
            <AppText variant="body" style={styles.heroHeadline} numberOfLines={2}>
              {profile.headline}
            </AppText>
          ) : null}

          {/* Pills */}
          <View style={styles.heroPills}>
            <StatusBadge status={application.status} />
            {profile?.experience ? (
              <View style={styles.heroPill}>
                <BriefcaseBusiness size={scale(11)} color="rgba(255,255,255,0.7)" />
                <AppText variant="caption" style={styles.heroPillText}>
                  {profile.experience}
                </AppText>
              </View>
            ) : null}
            {profile?.preferredLocation ? (
              <View style={styles.heroPill}>
                <MapPin size={scale(11)} color="rgba(255,255,255,0.7)" />
                <AppText variant="caption" style={styles.heroPillText}>
                  {profile.preferredLocation}
                </AppText>
              </View>
            ) : null}
          </View>

          {/* Applied for */}
          {application.job?.role ? (
            <View style={styles.appliedForRow}>
              <AppText variant="caption" style={styles.appliedForText}>
                Applied for: {application.job.role}
                {application.job.companyName ? ` at ${application.job.companyName}` : ''}
              </AppText>
            </View>
          ) : null}
        </View>

        {/* ── Professional Summary ── */}
        {(candidateProfile?.summary || profile.headline) ? (
          <View style={styles.section}>
            <SectionTitle label="About" />
            <View style={styles.card}>
              <View style={styles.aboutRow}>
                <Sparkles size={sizes.iconSm} color={colors.primary} />
                <AppText variant="body" color="textSecondary" style={styles.aboutText}>
                  {candidateProfile?.summary ?? profile.headline}
                </AppText>
              </View>
            </View>
          </View>
        ) : null}

        {isProfileFetching ? (
          <View style={styles.profileLoading}>
            <ActivityIndicator size="small" color={colors.primary} />
            <AppText variant="caption" color="textSecondary">Loading full job seeker profile…</AppText>
          </View>
        ) : null}
        {isProfileError ? (
          <View style={styles.profileNotice}>
            <AppText variant="caption" color="textSecondary">
              Showing the details attached to this application. The full profile could not be loaded.
            </AppText>
          </View>
        ) : null}

        {/* ── Details ── */}
        <View style={styles.section}>
          <SectionTitle label="Details" />
          <View style={styles.card}>
            <InfoRow
              icon={<BriefcaseBusiness size={sizes.iconSm} color={colors.primary} />}
              label="Experience"
              value={profile?.experience}
            />
            {profile?.experience && profile?.preferredLocation ? <RowDivider /> : null}
            <InfoRow
              icon={<MapPin size={sizes.iconSm} color={colors.primary} />}
              label="Preferred Location"
              value={profile?.preferredLocation}
            />
            {profile?.preferredLocation && profile?.preferredRole ? <RowDivider /> : null}
            <InfoRow
              icon={<Star size={sizes.iconSm} color={colors.primary} />}
              label="Preferred Role"
              value={profile?.preferredRole}
            />
            {profile?.preferredRole && profile?.education ? <RowDivider /> : null}
            <InfoRow
              icon={<GraduationCap size={sizes.iconSm} color={colors.primary} />}
              label="Education"
              value={profile?.education}
            />
            {profile?.education && profile?.certifications ? <RowDivider /> : null}
            <InfoRow
              icon={<Award size={sizes.iconSm} color={colors.primary} />}
              label="Certifications"
              value={profile?.certifications}
            />
            {profile?.certifications && profile?.languages ? <RowDivider /> : null}
            <InfoRow
              icon={<Languages size={sizes.iconSm} color={colors.primary} />}
              label="Languages"
              value={profile?.languages}
            />
            {profile?.languages && profile?.email ? <RowDivider /> : null}
            <InfoRow
              icon={<Mail size={sizes.iconSm} color={colors.primary} />}
              label="Email"
              value={profile?.email}
            />
            {(profile?.email || profile?.languages) && profile?.phone ? <RowDivider /> : null}
            <InfoRow
              icon={<Phone size={sizes.iconSm} color={colors.primary} />}
              label="Phone"
              value={profile?.phone}
            />
          </View>
        </View>

        {candidateExperiences.length ? (
          <View style={styles.section}>
            <SectionTitle label="Work experience" />
            <View style={styles.card}>
              {candidateExperiences.map((item, index) => (
                <React.Fragment key={`${item.id ?? item.title ?? 'experience'}-${index}`}>
                  {index > 0 ? <RowDivider /> : null}
                  <View style={styles.historyItem}>
                    <AppText variant="bodyBold">{item.title}</AppText>
                    <AppText variant="caption" color="textSecondary">
                      {[item.company, item.startDate, item.endDate ?? 'Present'].filter(Boolean).join(' · ')}
                    </AppText>
                    {item.description ? <AppText variant="caption" color="textSecondary" style={styles.historyDescription}>{item.description}</AppText> : null}
                  </View>
                </React.Fragment>
              ))}
            </View>
          </View>
        ) : null}

        {candidateEducation.length ? (
          <View style={styles.section}>
            <SectionTitle label="Education" />
            <View style={styles.card}>
              {candidateEducation.map((item, index) => (
                <React.Fragment key={`${item.id ?? item.degree ?? 'education'}-${index}`}>
                  {index > 0 ? <RowDivider /> : null}
                  <View style={styles.historyItem}>
                    <AppText variant="bodyBold">{item.degree}</AppText>
                    <AppText variant="caption" color="textSecondary">
                      {[item.institution, item.startYear, item.endYear ?? 'Present'].filter(Boolean).join(' · ')}
                    </AppText>
                  </View>
                </React.Fragment>
              ))}
            </View>
          </View>
        ) : null}

        {/* ── Salary ── */}
        {(profile?.currentSalary || profile?.expectedSalary) ? (
          <View style={styles.section}>
            <SectionTitle label="Salary" />
            <View style={styles.card}>
              <InfoRow
                icon={<IndianRupee size={sizes.iconSm} color={colors.primary} />}
                label="Current Salary"
                value={profile?.currentSalary}
              />
              {profile?.currentSalary && profile?.expectedSalary ? <RowDivider /> : null}
              <InfoRow
                icon={<IndianRupee size={sizes.iconSm} color={colors.primary} />}
                label="Expected Salary"
                value={profile?.expectedSalary}
              />
            </View>
          </View>
        ) : null}

        {/* ── Skills ── */}
        {skillList.length > 0 ? (
          <View style={styles.section}>
            <SectionTitle label="Skills" />
            <View style={styles.card}>
              <View style={styles.skillsRow}>
                <Wrench size={sizes.iconSm} color={colors.primary} style={{ marginTop: vs(2) }} />
                <View style={styles.chipWrap}>
                  {skillList.map((s, i) => <SkillChip key={i} label={s} />)}
                </View>
              </View>
            </View>
          </View>
        ) : null}

        {/* ── Resume ── */}
        {profile?.resumeUrl ? (
          <View style={styles.section}>
            <SectionTitle label="Resume" />
            <Pressable
              onPress={handleResumeOpen}
              style={({ pressed }) => [styles.card, styles.resumeCard, pressed && styles.resumeCardPressed]}
              accessibilityLabel="Open resume">
              <View style={styles.resumeIcon}>
                <FileText size={scale(24)} color={colors.primary} />
              </View>
              <View style={styles.resumeMeta}>
                <AppText variant="bodyBold">View Resume</AppText>
                <AppText variant="caption" color="primary">Tap to open PDF</AppText>
              </View>
              <Globe size={scale(16)} color={colors.primary} />
            </Pressable>
          </View>
        ) : null}

        {/* ── Application Info ── */}
        <View style={styles.section}>
          <SectionTitle label="Application" />
          <View style={styles.card}>
            <InfoRow
              icon={<CalendarCheck size={sizes.iconSm} color={colors.primary} />}
              label="Applied On"
              value={appliedDate}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionTitle label="Manage application" />
          <ApplicationActions
            applicationId={String(application.applicationId)}
            status={application.status}
            hasInterviewScheduled={Boolean(
              application.interviewAt ||
              application.interview?.interviewAt ||
              application.interviewDetails?.interviewAt,
            )}
            onUpdated={() => navigation.goBack()}
          />
        </View>

        <View style={{ height: vs(16) }} />
      </ScrollView>

      <Modal
        visible={isResumeViewerOpen}
        animationType="slide"
        onRequestClose={() => setIsResumeViewerOpen(false)}>
        <View style={styles.resumeViewer}>
          <View style={[styles.resumeViewerHeader, { paddingTop: insets.top }]}>
            <Pressable
              onPress={() => setIsResumeViewerOpen(false)}
              style={styles.resumeCloseButton}
              accessibilityRole="button"
              accessibilityLabel="Close resume">
              <ChevronLeft size={scale(22)} color={colors.text} />
            </Pressable>
            <AppText variant="bodyBold" numberOfLines={1} style={styles.resumeViewerTitle}>
              {resumeUrl ? getResumeFileName(resumeUrl) : 'Resume'}
            </AppText>
          </View>
          {resumeError ? (
            <View style={styles.resumeError}>
              <FileText size={scale(32)} color={colors.danger} />
              <AppText variant="bodyBold">Could not open this resume</AppText>
              <AppText variant="caption" color="textSecondary" style={styles.resumeErrorMessage}>
                {resumeError}
              </AppText>
              <Pressable
                onPress={() => setIsResumeViewerOpen(false)}
                style={styles.resumeErrorClose}
                accessibilityRole="button">
                <AppText variant="bodyBold" color="primary">Close</AppText>
              </Pressable>
            </View>
          ) : resumeSource ? (
            <Pdf
              source={resumeSource}
              style={styles.resumePdf}
              trustAllCerts={false}
              renderActivityIndicator={() => (
                <ActivityIndicator size="large" color={colors.primary} />
              )}
              onLoadComplete={() => setIsResumeLoading(false)}
              onError={error => {
                setIsResumeLoading(false);
                setResumeError(error.message || 'Check your connection and try again.');
              }}
            />
          ) : null}
          {isResumeLoading && !resumeError ? (
            <View style={styles.resumeLoading} pointerEvents="none">
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function getResumeFileName(resumeUrl: string): string {
  const fileName = resumeUrl.split(/[?#]/, 1)[0]?.split('/').pop();
  if (!fileName) return 'Resume';

  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
}

/* ─── Styles ─────────────────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  scrollContent: { paddingBottom: vs(8) },

  /* Hero */
  hero: {
    backgroundColor: colors.text,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: vs(28),
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: vs(20),
  },
  backBtn: {
    position: 'absolute',
    top: vs(16),
    left: spacing.lg,
    width: scale(34),
    height: scale(34),
    borderRadius: scale(17),
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: vs(14),
    gap: spacing.sm,
  },
  heroName: { color: colors.textOnPrimary, textAlign: 'center' },
  heroHeadline: {
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: vs(4),
    paddingHorizontal: spacing.xl,
  },
  heroPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: vs(12),
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(4),
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: vs(4),
  },
  heroPillText: { color: 'rgba(255,255,255,0.75)' },
  appliedForRow: {
    marginTop: vs(10),
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: vs(4),
  },
  appliedForText: { color: 'rgba(255,255,255,0.7)' },

  /* Badge */
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: vs(3),
    borderRadius: radius.pill,
  },
  badgeText: { fontWeight: '700', fontSize: font(11) },

  /* Sections */
  section: { marginHorizontal: spacing.lg, marginBottom: vs(16) },
  profileLoading: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: spacing.sm, marginHorizontal: spacing.lg, marginBottom: vs(16),
  },
  profileNotice: {
    marginHorizontal: spacing.lg, marginBottom: vs(16),
    padding: spacing.md, borderRadius: radius.md,
    backgroundColor: '#FFF8F0', borderWidth: 1, borderColor: colors.primarySoft,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: vs(8),
  },
  sectionAccent: {
    width: scale(3),
    height: scale(14),
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  sectionTitleText: { fontWeight: '700', letterSpacing: 0.8 },

  /* Card */
  card: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },

  /* About */
  aboutRow: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    alignItems: 'flex-start',
  },
  aboutText: { flex: 1, lineHeight: vs(20) },
  historyItem: { padding: spacing.lg, gap: vs(4) },
  historyDescription: { lineHeight: vs(18), marginTop: vs(2) },

  /* Info rows */
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  infoIcon: {
    width: scale(32),
    height: scale(32),
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  infoText: { flex: 1 },
  infoLabel: { fontWeight: '600', letterSpacing: 0.4, marginBottom: vs(2) },
  infoValue: { color: colors.text },
  infoLink: { color: colors.primary, textDecorationLine: 'underline' },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: spacing.lg + scale(32) + spacing.md,
  },

  /* Skills */
  skillsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    alignItems: 'flex-start',
  },
  chipWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: vs(4),
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  chipText: { color: colors.primary, fontWeight: '600' },

  /* Resume */
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  resumeCardPressed: { backgroundColor: colors.surface },
  resumeIcon: {
    width: scale(44),
    height: scale(44),
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  resumeMeta: { flex: 1, gap: vs(2) },
  resumeViewer: { flex: 1, backgroundColor: colors.background },
  resumeViewerHeader: {
    minHeight: scale(56),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  resumeCloseButton: {
    width: scale(40),
    height: scale(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeViewerTitle: { flex: 1 },
  resumePdf: { flex: 1, width: '100%' },
  resumeLoading: {
    ...StyleSheet.absoluteFill,
    top: scale(56),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  resumeError: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  resumeErrorMessage: { textAlign: 'center' },
  resumeErrorClose: {
    minHeight: scale(42),
    minWidth: scale(100),
    alignItems: 'center',
    justifyContent: 'center',
  },
});

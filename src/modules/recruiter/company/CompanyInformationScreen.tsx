import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppButton, AppText } from '../../../components/common';
import ScreenLayout from '../../../layout/ScreenLayout';
import { RecruiterScreenProps } from '../../../navigation/types';
import { useAppSelector } from '../../../store/hooks';
import { colors, font, radius, scale, spacing, vs } from '../../../theme';
import { useGetRecruiterProfileQuery } from '../api/recruiterApi';

function DetailRow({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.detailRow}>
      <AppText variant="body" color="textSecondary" style={styles.detailLabel}>{label}</AppText>
      <AppText variant="body" style={styles.detailValue}>{value?.trim() || 'Not provided'}</AppText>
    </View>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="h3" style={styles.sectionTitle}>{title}</AppText>
      {children}
    </View>
  );
}

export default function CompanyInformationScreen({ navigation }: RecruiterScreenProps<'CompanyInformation'>) {
  const { data: company, isLoading } = useGetRecruiterProfileQuery(undefined, { refetchOnMountOrArgChange: true });
  const user = useAppSelector(state => state.auth.user);
  const initials = (company?.companyName ?? 'YY').trim().slice(0, 2).toUpperCase() || 'YY';

  return (
    <ScreenLayout
      title="Company information"
      showBack
      scroll
      padded
      footer={<AppButton title="Edit information" variant="outline" onPress={() => navigation.navigate('EditCompany')} />}>
      <View style={styles.companyHeader}>
        <View style={styles.companyMark}><AppText style={styles.initials}>{initials}</AppText></View>
        <View style={styles.companyHeading}>
          <AppText variant="h2" numberOfLines={2}>{company?.companyName || (isLoading ? 'Loading company…' : 'Your company')}</AppText>
          <AppText variant="body" color="textSecondary">{company?.companyIndustry?.trim() || 'Company details'}</AppText>
        </View>
      </View>

      <DetailSection title="Business details">
        <DetailRow label="Company name" value={company?.companyName} />
        <DetailRow label="Industry" value={company?.companyIndustry} />
        <DetailRow label="Location" value={company?.companyLocation} />
        <DetailRow label="Website" value={company?.companyWebsite} />
      </DetailSection>

      <DetailSection title="Company contact">
        <DetailRow label="Account email" value={user?.email} />
        <DetailRow label="Phone" value={user?.phone ? `+91 ${user.phone}` : undefined} />
      </DetailSection>

      <DetailSection title="About company">
        <AppText variant="body" color="textSecondary" style={styles.about}>
          {company?.companyDescription?.trim() || 'Not provided'}
        </AppText>
      </DetailSection>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  companyHeader: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingBottom: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  companyMark: {
    width: scale(66), height: scale(66), borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F0F2',
  },
  initials: { fontSize: font(22), fontWeight: '800', color: colors.text },
  companyHeading: { flex: 1, gap: vs(3) },
  section: { marginTop: spacing.lg },
  sectionTitle: { marginBottom: spacing.xs },
  detailRow: {
    minHeight: vs(42), flexDirection: 'row', alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, gap: spacing.sm,
  },
  detailLabel: { flex: 1 },
  detailValue: { flex: 1.15, color: colors.text },
  about: { lineHeight: vs(22), paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
});

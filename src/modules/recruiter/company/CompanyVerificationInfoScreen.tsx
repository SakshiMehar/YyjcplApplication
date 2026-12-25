import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Building2, Globe, MapPin, Tag } from 'lucide-react-native';
import { AppButton, AppText, Card } from '../../../components/common';
import ScreenLayout from '../../../layout/ScreenLayout';
import { RecruiterScreenProps } from '../../../navigation/types';
import {
  useGetRecruiterProfileQuery,
  useUpsertRecruiterProfileMutation,
} from '../api/recruiterApi';
import { colors, radius, scale, spacing, vs } from '../../../theme';

type InfoFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  icon: React.ReactNode;
  multiline?: boolean;
  keyboardType?: 'default' | 'url';
};

function InfoField({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  multiline = false,
  keyboardType = 'default',
}: InfoFieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="caption" style={styles.fieldLabel}>{label}</AppText>
      <View style={[styles.inputShell, multiline && styles.inputShellMultiline]}>
        <View style={styles.fieldIcon}>{icon}</View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          multiline={multiline}
          keyboardType={keyboardType}
          autoCapitalize={keyboardType === 'url' ? 'none' : 'sentences'}
          autoCorrect={false}
          textAlignVertical={multiline ? 'top' : 'center'}
          selectionColor={colors.primary}
          style={[styles.input, multiline && styles.inputMultiline]}
        />
      </View>
    </View>
  );
}

export default function CompanyVerificationInfoScreen({
  navigation,
}: RecruiterScreenProps<'CompanyVerificationInfo'>) {
  const { data: profile, isLoading: isLoadingProfile } = useGetRecruiterProfileQuery();
  const [saveProfile, { isLoading: isSaving }] = useUpsertRecruiterProfileMutation();
  const [companyName, setCompanyName] = useState('');
  const [companyIndustry, setCompanyIndustry] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companyLocation, setCompanyLocation] = useState('');

  useEffect(() => {
    if (!profile) return;
    setCompanyName(profile.companyName ?? '');
    setCompanyIndustry(profile.companyIndustry ?? '');
    setCompanyWebsite(profile.companyWebsite ?? '');
    setCompanyLocation(profile.companyLocation ?? '');
  }, [profile]);

  const handleContinue = async () => {
    if (!companyName.trim()) {
      Alert.alert('Company name required', 'Enter your registered company name to continue.');
      return;
    }
    try {
      await saveProfile({
        companyName: companyName.trim(),
        companyIndustry: companyIndustry.trim() || undefined,
        companyWebsite: companyWebsite.trim() || undefined,
        companyLocation: companyLocation.trim() || undefined,
      }).unwrap();
      navigation.navigate('RecruiterVerificationDocuments');
    } catch (error) {
      const response = error as { data?: { message?: string; error?: string } };
      Alert.alert(
        'Could not save company information',
        response.data?.message ?? response.data?.error ?? 'Check your connection and try again.',
      );
    }
  };

  return (
    <ScreenLayout
      title="Company Information"
      showBack
      scroll
      padded
      footer={
        <AppButton
          title="Save & continue"
          onPress={handleContinue}
          loading={isSaving || isLoadingProfile}
          disabled={isLoadingProfile}
        />
      }>
      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
        <AppText variant="caption" style={styles.progressText}>1 of 3</AppText>
      </View>

      <AppText variant="h3" style={styles.heading}>Tell us about your company</AppText>
      <AppText color="textSecondary" style={styles.description}>
        Use your registered company details. You can review and update these before continuing.
      </AppText>

      <Card style={styles.formCard}>
        <InfoField
          label="Registered company name *"
          value={companyName}
          onChangeText={setCompanyName}
          placeholder="Enter your registered company name"
          icon={<Building2 size={scale(18)} color={colors.textSecondary} />}
        />
        <InfoField
          label="Industry"
          value={companyIndustry}
          onChangeText={setCompanyIndustry}
          placeholder="e.g. Information Technology"
          icon={<Tag size={scale(18)} color={colors.textSecondary} />}
        />
        <InfoField
          label="Website"
          value={companyWebsite}
          onChangeText={setCompanyWebsite}
          placeholder="https://example.com"
          keyboardType="url"
          icon={<Globe size={scale(18)} color={colors.textSecondary} />}
        />
        <InfoField
          label="Office address"
          value={companyLocation}
          onChangeText={setCompanyLocation}
          placeholder="Enter your company office address"
          icon={<MapPin size={scale(18)} color={colors.textSecondary} />}
          multiline
        />
      </Card>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: vs(4), marginBottom: spacing.xl },
  progressTrack: { flex: 1, height: vs(8), borderRadius: radius.pill, backgroundColor: '#E8E6E5', overflow: 'hidden' },
  progressFill: { width: '33.33%', height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
  progressText: { fontWeight: '700', color: colors.textSecondary },
  heading: { marginBottom: spacing.xs },
  description: { lineHeight: 21, marginBottom: spacing.lg },
  formCard: { padding: spacing.md, borderRadius: scale(14) },
  field: { marginBottom: spacing.md },
  fieldLabel: { fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  inputShell: {
    minHeight: vs(48),
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#B9BDC4',
    borderRadius: radius.md,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
  },
  inputShellMultiline: { alignItems: 'flex-start', minHeight: vs(88), paddingTop: spacing.sm },
  fieldIcon: { width: scale(28), alignItems: 'center', marginRight: spacing.xs },
  input: { flex: 1, color: colors.text, fontSize: scale(15), paddingVertical: vs(10) },
  inputMultiline: { minHeight: vs(74), paddingTop: 0 },
});

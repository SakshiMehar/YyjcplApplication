import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { BriefcaseBusiness, MapPin, Search, UsersRound } from 'lucide-react-native';
import { AppText, EmptyState } from '../../../components/common';
import { ScreenLayout } from '../../../layout';
import { colors, font, MAX_FONT_MULTIPLIER, radius, scale, spacing, vs } from '../../../theme';
import { useThemeMode } from '../../../theme/ThemeMode';
import {
  RecruiterSearchRecord,
  RecruiterSearchType,
  useSearchRecruiterQuery,
} from '../api/recruiterApi';

const TYPES: { value: RecruiterSearchType; label: string }[] = [
  { value: 'JOBS', label: 'Jobs' },
  { value: 'APPLICANTS', label: 'Applicants' },
  { value: 'SHORTLISTED', label: 'Shortlisted' },
];

function nested(record: RecruiterSearchRecord, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as RecruiterSearchRecord;
    }
  }
  return {};
}

function field(record: RecruiterSearchRecord, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
  }
  return undefined;
}

function SearchResultCard({ item, type }: { item: RecruiterSearchRecord; type: RecruiterSearchType }) {
  const { palette } = useThemeMode();
  const company = nested(item, 'company');
  const job = nested(item, 'job');
  const candidate = nested(item, 'jobSeekerProfile', 'candidate', 'profile', 'user');
  const isJobs = type === 'JOBS';
  const title = isJobs
    ? field(item, 'role', 'title', 'jobTitle') ?? 'Untitled job'
    : field(item, 'applicantName', 'jobSeekerName', 'candidateName', 'name') ??
      field(candidate, 'name', 'fullName') ?? 'Applicant';
  const subtitle = isJobs
    ? field(item, 'companyName') ?? field(company, 'name', 'companyName') ?? 'Company'
    : field(job, 'role', 'title') ?? field(item, 'jobTitle', 'role', 'headline') ?? field(candidate, 'headline') ?? 'Applicant profile';
  const location = field(item, 'location', 'preferredLocation') ?? field(job, 'location') ?? field(candidate, 'location');
  const status = field(item, 'status', 'approvalStatus');
  const detail = isJobs
    ? [field(item, 'salary'), field(item, 'experience') && `${field(item, 'experience')} experience`]
        .filter(Boolean).join('  ·  ')
    : [field(item, 'experience'), field(item, 'appliedAt')]
        .filter(Boolean).join('  ·  ');

  return (
    <View style={[styles.resultCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={styles.resultIcon}>
        {isJobs ? <BriefcaseBusiness size={scale(20)} color={colors.primary} /> : <UsersRound size={scale(20)} color={colors.primary} />}
      </View>
      <View style={styles.resultBody}>
        <View style={styles.resultTitleLine}>
          <AppText variant="bodyBold" numberOfLines={1} style={styles.resultTitle}>{title}</AppText>
          {status ? <AppText variant="caption" style={[styles.status, { color: colors.primary }]}>{status.replace(/_/g, ' ')}</AppText> : null}
        </View>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>{subtitle}</AppText>
        {detail ? <AppText variant="caption" color="textSecondary" numberOfLines={2}>{detail}</AppText> : null}
        {location ? (
          <View style={styles.locationLine}>
            <MapPin size={scale(13)} color={palette.textMuted} />
            <AppText variant="caption" color="textMuted" numberOfLines={1}>{location}</AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default function CandidateSearchScreen() {
  const { palette } = useThemeMode();
  const [type, setType] = useState<RecruiterSearchType>('JOBS');
  const [keyword, setKeyword] = useState('');
  const [submittedKeyword, setSubmittedKeyword] = useState('');
  const { data = [], isLoading, isFetching, isError, refetch } = useSearchRecruiterQuery({
    type,
    keyword: submittedKeyword || undefined,
  });
  const emptyCopy = useMemo(() => {
    if (submittedKeyword) return `No ${type.toLowerCase()} matched “${submittedKeyword}”.`;
    return `There are no ${type.toLowerCase()} to show right now.`;
  }, [submittedKeyword, type]);

  const submitSearch = () => {
    Keyboard.dismiss();
    setSubmittedKeyword(keyword.trim());
  };

  return (
    <ScreenLayout title="Recruiter search" showBack edges={['top']} scroll={false} padded={false}>
      <FlatList
        data={data}
        keyExtractor={(item, index) => `${type}-${item.id ?? item.jobId ?? item.applicationId ?? 'result'}-${index}`}
        contentContainerStyle={[styles.listContent, { backgroundColor: palette.background }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => { refetch(); }} tintColor={colors.primary} colors={[colors.primary]} />}
        ListHeaderComponent={(
          <View>
            <AppText variant="h2" style={styles.heading}>Find what you need</AppText>
            <AppText color="textSecondary" style={styles.subtitle}>Search your jobs, applicants, and shortlist.</AppText>
            <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Search size={scale(20)} color={palette.textSecondary} />
              <TextInput
                value={keyword}
                onChangeText={setKeyword}
                onSubmitEditing={submitSearch}
                placeholder={`Search ${type.toLowerCase()}…`}
                placeholderTextColor={palette.textMuted}
                returnKeyType="search"
                maxFontSizeMultiplier={MAX_FONT_MULTIPLIER}
                selectionColor={colors.primary}
                style={[styles.input, { color: palette.text }]}
              />
              <Pressable onPress={submitSearch} style={styles.searchAction} accessibilityRole="button" accessibilityLabel="Search">
                <Search size={scale(19)} color={colors.textOnPrimary} />
              </Pressable>
            </View>
            <View style={styles.typeTabs}>
              {TYPES.map(option => {
                const active = type === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setType(option.value)}
                    style={[styles.typeTab, { backgroundColor: active ? colors.primary : palette.surface, borderColor: active ? colors.primary : palette.border }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}>
                    <AppText variant="caption" style={[styles.typeTabLabel, { color: active ? colors.textOnPrimary : palette.textSecondary }]}>
                      {option.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
            <AppText variant="caption" color="textSecondary" style={styles.resultCount}>
              {isLoading ? 'Searching…' : `${data.length} result${data.length === 1 ? '' : 's'}`}
            </AppText>
          </View>
        )}
        renderItem={({ item }) => <SearchResultCard item={item} type={type} />}
        ItemSeparatorComponent={SearchResultSeparator}
        ListEmptyComponent={!isLoading && !isFetching ? (
          <EmptyState
            title={isError ? 'Search could not load' : 'No results found'}
            message={isError ? 'Check your connection and pull down to try again.' : emptyCopy}
          />
        ) : undefined}
      />
    </ScreenLayout>
  );
}

const SearchResultSeparator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  separator: { height: vs(12) },
  typeTabLabel: { fontWeight: '700' },
  listContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: vs(30) },
  heading: { marginBottom: vs(3) },
  subtitle: { marginBottom: spacing.lg },
  searchBox: {
    minHeight: vs(54), flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingLeft: spacing.md, paddingRight: vs(5), borderWidth: 1, borderRadius: radius.lg,
  },
  input: { flex: 1, minWidth: 0, fontSize: font(14), paddingVertical: vs(8) },
  searchAction: {
    width: scale(42), height: scale(42), borderRadius: radius.md,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  typeTabs: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  typeTab: { flex: 1, minHeight: vs(38), alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs, borderWidth: 1, borderRadius: radius.pill },
  resultCount: { marginTop: spacing.lg, marginBottom: spacing.sm },
  resultCard: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderWidth: 1, borderRadius: radius.lg },
  resultIcon: { width: scale(42), height: scale(42), borderRadius: radius.md, backgroundColor: '#FFF1E6', alignItems: 'center', justifyContent: 'center' },
  resultBody: { flex: 1, minWidth: 0, gap: vs(4) },
  resultTitleLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  resultTitle: { flex: 1 },
  status: { fontWeight: '700', textTransform: 'capitalize' },
  locationLine: { flexDirection: 'row', alignItems: 'center', gap: vs(3), marginTop: vs(2) },
});

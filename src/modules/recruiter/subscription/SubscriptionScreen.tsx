import React, { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, ChevronLeft, ChevronRight, Phone } from 'lucide-react-native';
import { AppText } from '../../../components/common';
import Pressable from '../../../components/common/InteractivePressable';
import { RecruiterStackParamList } from '../../../navigation/types';
import { colors, font, radius, scale, spacing, vs } from '../../../theme';
import { useThemeMode } from '../../../theme/ThemeMode';
import { useActivateRecruiterPlanMutation, useGetCurrentRecruiterPlanQuery, useGetPlansQuery } from '../api/recruiterApi';
import { RECRUITER_SUBSCRIPTION_PLANS } from './plans';

type Nav = NativeStackNavigationProp<RecruiterStackParamList>;
type SubscriptionRoute = RouteProp<RecruiterStackParamList, 'Subscription'>;

function formatPrice(price: number) {
  return price === 0 ? '₹0' : `₹${price.toLocaleString('en-IN')}`;
}

export default function SubscriptionScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<SubscriptionRoute>();
  const { palette } = useThemeMode();
  const [selectedPlanId, setSelectedPlanId] = useState(route.params?.planId?.toLowerCase() ?? 'business');
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const { data: apiPlans, isError: plansFailed } = useGetPlansQuery();
  const { data: currentPlan } = useGetCurrentRecruiterPlanQuery();
  const [activatePlan, { isLoading: activating }] = useActivateRecruiterPlanMutation();
  const plans = useMemo(() => {
    if (!apiPlans?.length) return RECRUITER_SUBSCRIPTION_PLANS;
    return apiPlans.map(plan => {
      const id = plan.code.toLowerCase();
      const fallback = RECRUITER_SUBSCRIPTION_PLANS.find(item => item.id === id);
      const jobLimit = plan.jobPostLimit || fallback?.summary.match(/^(\d+)/)?.[1];
      const profileLimit = plan.candidateSearchLimit || fallback?.summary.match(/Up to ([\d,]+)/i)?.[1];
      const summary = [
        jobLimit ? `${jobLimit} ${id === 'free' ? 'active job' : 'job postings'}` : undefined,
        profileLimit ? `Up to ${Number(String(profileLimit).replace(/,/g, '')).toLocaleString('en-IN')} candidate profiles` : undefined,
      ].filter(Boolean).join(' · ') || fallback?.summary || 'Plan limits provided by YYJCPL';
      return {
        id,
        name: plan.name,
        price: plan.price,
        durationDays: plan.durationDays,
        summary,
        features: plan.features.length ? plan.features : fallback?.features ?? [],
        recommended: fallback?.recommended,
      };
    });
  }, [apiPlans]);
  const selectedPlan = plans.find(plan => plan.id === selectedPlanId) ?? plans[0];

  useEffect(() => {
    if (route.params?.planId) setSelectedPlanId(route.params.planId.toLowerCase());
  }, [route.params?.planId]);

  useEffect(() => {
    if (apiPlans?.length && !apiPlans.some(plan => plan.code.toLowerCase() === selectedPlanId)) {
      const recommended = apiPlans.find(plan => plan.code.toLowerCase() === 'business');
      setSelectedPlanId((recommended ?? apiPlans[0]).code.toLowerCase());
    }
  }, [apiPlans, selectedPlanId]);

  const openEnquiry = () => {
    if (selectedPlan) {
      navigation.navigate('SubscriptionEnquiry', { planId: selectedPlan.id });
    }
  };

  const continueWithPlan = async () => {
    if (!selectedPlan) return;
    if (selectedPlan.id !== 'free') {
      openEnquiry();
      return;
    }
    try {
      await activatePlan({ plan: 'FREE' }).unwrap();
      Alert.alert('Free plan activated', 'Your Free plan is active. You can post a job within its limit.');
    } catch (error) {
      const body = (error as { data?: { message?: string; error?: string } })?.data;
      Alert.alert('Could not activate plan', body?.message ?? body?.error ?? 'Please try again.');
    }
  };

  const expiryText = currentPlan?.expiresAt
    ? new Date(currentPlan.expiresAt).toLocaleDateString()
    : undefined;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={scale(10)}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <ChevronLeft size={scale(25)} color={palette.text} />
        </Pressable>
        <View style={styles.headerTitle}>
          <AppText style={styles.brandTitle}>
            YYJCPL <AppText style={styles.brandAccent}>Jobs</AppText>
          </AppText>
          <AppText variant="caption" color="textSecondary">Recruiter App</AppText>
        </View>
        <View style={styles.headerSide} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <AppText variant="h1" style={styles.pageTitle}>Upgrade your hiring</AppText>
        <AppText color="textSecondary" style={styles.subtitle}>
          Choose the plan that fits your hiring needs.
        </AppText>

        {currentPlan ? (
          <View style={[styles.currentPlanCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <AppText variant="bodyBold">Current plan: {currentPlan.planName}</AppText>
            <AppText variant="caption" color="textSecondary" style={styles.currentPlanDetail}>
              {currentPlan.activeJobCount !== undefined ? `${currentPlan.activeJobCount} active jobs` : ''}
              {currentPlan.activeJobCount !== undefined && currentPlan.remainingJobSlots !== undefined ? ' · ' : ''}
              {currentPlan.remainingJobSlots !== undefined ? `${currentPlan.remainingJobSlots} slots remaining` : ''}
              {expiryText ? ` · Expires ${expiryText}` : ''}
            </AppText>
          </View>
        ) : null}

        {plansFailed ? (
          <AppText variant="caption" color="textSecondary" style={styles.loadNote}>
            Showing the plan details currently available in the app. Server plan data could not be loaded.
          </AppText>
        ) : null}

        <View style={styles.planList}>
          {plans.map(plan => {
            const isSelected = selectedPlanId === plan.id;
            const isExpanded = expandedPlanId === plan.id;
            return (
              <View
                key={plan.id}
                style={[
                  styles.planCard,
                  { backgroundColor: palette.surface, borderColor: isSelected ? colors.primary : palette.border },
                  isSelected && styles.planCardSelected,
                ]}>
                <Pressable
                  onPress={() => setSelectedPlanId(plan.id)}
                  style={styles.planSelectArea}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${plan.name} plan, ${formatPrice(plan.price)} for ${plan.durationDays} days`}>
                  <View style={[styles.radioOuter, { borderColor: isSelected ? colors.primary : palette.textSecondary }]}>
                    {isSelected ? <View style={styles.radioInner} /> : null}
                  </View>
                  <View style={styles.planCopy}>
                    <View style={styles.planNameRow}>
                      <AppText variant="h3" style={styles.planName}>{plan.name}</AppText>
                      {plan.recommended ? (
                        <View style={styles.recommendedBadge}>
                          <AppText style={styles.recommendedText}>Recommended</AppText>
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.priceRow}>
                      <AppText style={styles.price}>{formatPrice(plan.price)}</AppText>
                      <AppText color="textSecondary"> / {plan.durationDays} days</AppText>
                    </View>
                    <AppText color="textSecondary" style={styles.limits}>
                      {plan.summary}
                    </AppText>
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                  style={styles.detailsToggle}
                  accessibilityRole="button"
                  accessibilityLabel={`${isExpanded ? 'Hide' : 'View'} ${plan.name} features`}>
                  <AppText variant="caption" color="primary">
                    {isExpanded ? 'Hide features' : 'View features'}
                  </AppText>
                  {isExpanded
                    ? <ChevronDown size={scale(15)} color={colors.primary} />
                    : <ChevronRight size={scale(15)} color={colors.primary} />}
                </Pressable>
                {isExpanded ? (
                  <View style={[styles.featureList, { borderTopColor: palette.border }]}>
                    {plan.features.map(feature => (
                      <View key={feature} style={styles.featureRow}>
                        <View style={styles.featureDot} />
                        <AppText variant="caption" color="textSecondary" style={styles.featureText}>{feature}</AppText>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <AppText variant="caption" color="textSecondary" style={styles.taxNote}>
          Applicable taxes and final plan terms will be confirmed by the YYJCPL team.
        </AppText>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: palette.background, borderTopColor: palette.border }]}>
        <AppText variant="caption" color="textSecondary" align="center" style={styles.footerNote}>
          {selectedPlan?.id === 'free' ? 'Activate the Free plan to start hiring.' : 'Contact our team to purchase or upgrade a plan.'}
        </AppText>
        <Pressable
          onPress={continueWithPlan}
          style={({ pressed }) => [styles.contactButton, pressed && styles.contactButtonPressed]}
          accessibilityRole="button">
          <Phone size={scale(20)} color={colors.textOnPrimary} fill={colors.textOnPrimary} />
          <AppText variant="button" color="textOnPrimary">{activating ? 'Activating…' : selectedPlan?.id === 'free' ? 'Activate Free plan' : 'Contact us'}</AppText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: {
    minHeight: vs(58),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: { width: scale(40), justifyContent: 'center' },
  headerTitle: { flex: 1, alignItems: 'center' },
  headerSide: { width: scale(40) },
  brandTitle: { fontSize: font(18), fontWeight: '800', lineHeight: font(23) },
  brandAccent: { color: colors.primary },
  content: { paddingHorizontal: spacing.lg, paddingTop: vs(19), paddingBottom: vs(18) },
  currentPlanCard: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: vs(14) },
  currentPlanDetail: { marginTop: vs(3), lineHeight: vs(18) },
  loadNote: { marginTop: vs(9), lineHeight: vs(18) },
  pageTitle: { fontSize: font(27), lineHeight: font(34), fontWeight: '800' },
  subtitle: { marginTop: vs(3), fontSize: font(15), lineHeight: vs(22) },
  planList: { gap: vs(12), marginTop: vs(19) },
  planCard: { borderWidth: 1.2, borderRadius: radius.md, overflow: 'hidden' },
  planCardSelected: { borderWidth: 1.8 },
  planSelectArea: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.md },
  radioOuter: {
    width: scale(22), height: scale(22), borderRadius: scale(11), borderWidth: 1.8,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  radioInner: { width: scale(11), height: scale(11), borderRadius: scale(6), backgroundColor: colors.primary },
  planCopy: { flex: 1, minWidth: 0 },
  planNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  planName: { fontSize: font(19), lineHeight: font(24), fontWeight: '800' },
  recommendedBadge: { backgroundColor: colors.primaryDark, borderRadius: radius.sm, paddingHorizontal: scale(7), paddingVertical: vs(2) },
  recommendedText: { color: colors.textOnPrimary, fontSize: font(10), lineHeight: font(14), fontWeight: '700' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: vs(1) },
  price: { color: colors.primaryDark, fontSize: font(18), lineHeight: font(24), fontWeight: '800' },
  limits: { marginTop: vs(3), fontSize: font(13), lineHeight: vs(18) },
  detailsToggle: { minHeight: vs(31), flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: scale(3), paddingHorizontal: spacing.md, paddingBottom: vs(5) },
  featureList: { borderTopWidth: StyleSheet.hairlineWidth, marginHorizontal: spacing.md, paddingTop: vs(8), paddingBottom: vs(10), gap: vs(5) },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  featureDot: { width: scale(5), height: scale(5), borderRadius: scale(3), backgroundColor: colors.primary, marginTop: vs(6) },
  featureText: { flex: 1, lineHeight: vs(18) },
  taxNote: { marginTop: vs(12), lineHeight: vs(18), textAlign: 'center' },
  footer: { paddingHorizontal: spacing.lg, paddingTop: vs(10), paddingBottom: vs(12), borderTopWidth: StyleSheet.hairlineWidth },
  footerNote: { marginBottom: vs(10) },
  contactButton: {
    minHeight: vs(50), borderRadius: radius.md, backgroundColor: colors.primaryDark,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md,
    paddingHorizontal: spacing.lg, boxShadow: `0px 5px 12px rgba(249, 115, 22, 0.2)`,
  },
  contactButtonPressed: { opacity: 0.86 },
});

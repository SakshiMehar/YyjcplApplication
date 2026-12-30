import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, MessageCircle } from 'lucide-react-native';
import { AppInput, AppText } from '../../../components/common';
import Pressable from '../../../components/common/InteractivePressable';
import { RecruiterStackParamList } from '../../../navigation/types';
import { useAppSelector } from '../../../store/hooks';
import { colors, font, radius, scale, spacing, vs } from '../../../theme';
import { useThemeMode } from '../../../theme/ThemeMode';
import { useGetPlansQuery, useGetRecruiterProfileQuery } from '../api/recruiterApi';
import { RECRUITER_SUBSCRIPTION_PLANS } from './plans';
import { RECRUITER_SUBSCRIPTION_WHATSAPP_NUMBER } from './subscriptionConfig';

type Nav = NativeStackNavigationProp<RecruiterStackParamList>;
type EnquiryRoute = RouteProp<RecruiterStackParamList, 'SubscriptionEnquiry'>;

function formatPrice(price: number) {
  return price === 0 ? '₹0' : `₹${price.toLocaleString('en-IN')}`;
}

export default function SubscriptionEnquiryScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<EnquiryRoute>();
  const { palette } = useThemeMode();
  const user = useAppSelector(state => state.auth.user);
  const { data: profile } = useGetRecruiterProfileQuery();
  const { data: apiPlans } = useGetPlansQuery();
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [mobile, setMobile] = useState(user?.phone ?? '');
  const [message, setMessage] = useState('');
  const apiPlan = apiPlans?.find(item => item.code.toLowerCase() === route.params.planId.toLowerCase());
  const localPlan = RECRUITER_SUBSCRIPTION_PLANS.find(item => item.id === route.params.planId);
  const plan = apiPlan ? {
    id: apiPlan.code.toLowerCase(),
    name: apiPlan.name,
    price: apiPlan.price,
    durationDays: apiPlan.durationDays,
    summary: [
      apiPlan.jobPostLimit ? `${apiPlan.jobPostLimit} job postings` : undefined,
      apiPlan.candidateSearchLimit ? `Up to ${apiPlan.candidateSearchLimit.toLocaleString('en-IN')} candidate profiles` : undefined,
    ].filter(Boolean).join(' · ') || localPlan?.summary || 'Plan limits provided by YYJCPL',
  } : localPlan;

  useEffect(() => {
    if (profile?.companyName) setCompanyName(current => current || profile.companyName || '');
  }, [profile?.companyName]);

  const sendEnquiry = async () => {
    if (!plan) {
      Alert.alert('Plan unavailable', 'Go back and select a plan before contacting our team.');
      return;
    }
    if (!companyName.trim() || !contactPerson.trim()) {
      Alert.alert('Details required', 'Enter your company name and contact person.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      Alert.alert('Check your email', 'Enter a valid email address so our team can reach you.');
      return;
    }
    const digits = mobile.replace(/\D/g, '');
    if (digits.length < 10) {
      Alert.alert('Check your mobile number', 'Enter a valid mobile number with at least 10 digits.');
      return;
    }
    if (!RECRUITER_SUBSCRIPTION_WHATSAPP_NUMBER) {
      Alert.alert(
        'WhatsApp contact not configured',
        'The plans screen is ready. YYJCPL’s official WhatsApp number needs to be added before enquiries can open a chat.',
      );
      return;
    }

    const enquiry = [
      'Hello YYJCPL team, I would like to enquire about a recruiter subscription plan.',
      `Plan: ${plan.name}`,
      `Proposed price: ${formatPrice(plan.price)} for ${plan.durationDays} days`,
      `Plan limits: ${plan.summary}`,
      `Company: ${companyName.trim()}`,
      `Contact person: ${contactPerson.trim()}`,
      `Email: ${email.trim()}`,
      `Mobile: ${mobile.trim()}`,
      ...(message.trim() ? [`Message: ${message.trim()}`] : []),
    ].join('\n');
    const url = `https://wa.me/${RECRUITER_SUBSCRIPTION_WHATSAPP_NUMBER}?text=${encodeURIComponent(enquiry)}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Could not open WhatsApp', 'Install or update WhatsApp, then try again.');
    }
  };

  if (!plan) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: palette.background }]}>
        <AppText variant="h3" align="center">Plan not found</AppText>
        <Pressable onPress={() => navigation.goBack()} style={styles.missingBack}>
          <AppText color="primary">Go back and choose a plan</AppText>
        </Pressable>
      </SafeAreaView>
    );
  }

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
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}>
        <AppText variant="h1" style={styles.pageTitle}>Contact us</AppText>
        <View style={[styles.planSummary, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.planAccent} />
          <View style={styles.planSummaryBody}>
            <AppText variant="h3" style={styles.planTitle}>{plan.name} plan</AppText>
            <View style={styles.priceRow}>
              <AppText style={styles.price}>{formatPrice(plan.price)}</AppText>
              <AppText color="textSecondary"> / {plan.durationDays} days</AppText>
            </View>
            <AppText color="textSecondary" style={styles.planLimits}>{plan.summary}</AppText>
          </View>
        </View>
        <AppText color="textSecondary" style={styles.intro}>
          Our team will help you activate your selected plan.
        </AppText>

        <AppInput
          label="Company name"
          value={companyName}
          onChangeText={setCompanyName}
          placeholder="Enter company name"
          autoCapitalize="words"
          returnKeyType="next"
          accessibilityLabel="Company name"
        />
        <AppInput
          label="Contact person"
          value={contactPerson}
          onChangeText={setContactPerson}
          placeholder="Enter contact person name"
          autoCapitalize="words"
          returnKeyType="next"
          accessibilityLabel="Contact person"
        />
        <AppInput
          label="Email address"
          value={email}
          onChangeText={setEmail}
          placeholder="Enter email address"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          accessibilityLabel="Email address"
        />
        <AppInput
          label="Mobile number"
          value={mobile}
          onChangeText={setMobile}
          placeholder="Enter mobile number"
          keyboardType="phone-pad"
          returnKeyType="next"
          accessibilityLabel="Mobile number"
        />
        <AppInput
          label="Message (optional)"
          value={message}
          onChangeText={setMessage}
          placeholder="Enter your message"
          multiline
          textAlignVertical="top"
          maxLength={1000}
          fieldStyle={styles.messageField}
          style={styles.messageInput}
          accessibilityLabel="Optional message"
        />
        <AppText variant="caption" color="textSecondary" align="center" style={styles.paymentNote}>
          No online payment is required in the app.
        </AppText>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: palette.background, borderTopColor: palette.border }]}>
        <Pressable
          onPress={sendEnquiry}
          style={({ pressed }) => [styles.sendButton, pressed && styles.sendButtonPressed]}
          accessibilityRole="button">
          <MessageCircle size={scale(19)} color={colors.textOnPrimary} />
          <AppText variant="button" color="textOnPrimary">Send purchase enquiry</AppText>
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
  content: { paddingHorizontal: spacing.lg, paddingTop: vs(18), paddingBottom: vs(16) },
  pageTitle: { fontSize: font(27), lineHeight: font(34), fontWeight: '800', marginBottom: vs(12) },
  planSummary: { minHeight: vs(90), flexDirection: 'row', borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  planAccent: { width: scale(4), backgroundColor: colors.primary, marginVertical: spacing.sm, marginLeft: spacing.sm },
  planSummaryBody: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: vs(8) },
  planTitle: { fontSize: font(17), lineHeight: font(22), fontWeight: '800' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline' },
  price: { color: colors.primaryDark, fontSize: font(17), lineHeight: font(23), fontWeight: '800' },
  planLimits: { fontSize: font(12), lineHeight: vs(17) },
  intro: { fontSize: font(14), lineHeight: vs(21), marginTop: vs(12), marginBottom: vs(13) },
  messageField: { height: vs(94), alignItems: 'flex-start', paddingTop: vs(10) },
  messageInput: { minHeight: vs(78), paddingTop: 0 },
  paymentNote: { marginTop: vs(1), marginBottom: vs(4) },
  footer: { paddingHorizontal: spacing.lg, paddingTop: vs(10), paddingBottom: vs(12), borderTopWidth: StyleSheet.hairlineWidth },
  sendButton: {
    minHeight: vs(50), borderRadius: radius.md, backgroundColor: colors.primaryDark,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
  sendButtonPressed: { opacity: 0.86 },
  missingBack: { alignSelf: 'center', padding: spacing.lg },
});

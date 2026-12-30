import React from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ApplicantDetailsScreen from '../modules/recruiter/applications/ApplicantDetailsScreen';
import ApplicationsScreen from '../modules/recruiter/applications/ApplicationsScreen';
import CandidateDetailsScreen from '../modules/recruiter/candidates/CandidateDetailsScreen';
import CandidateSearchScreen from '../modules/recruiter/candidates/CandidateSearchScreen';
import CompanyProfileScreen from '../modules/recruiter/company/CompanyProfileScreen';
import CompanyInformationScreen from '../modules/recruiter/company/CompanyInformationScreen';
import EditCompanyScreen from '../modules/recruiter/company/EditCompanyScreen';
import CompanyVerificationInfoScreen from '../modules/recruiter/company/CompanyVerificationInfoScreen';
import RecruiterVerificationDocumentsScreen from '../modules/recruiter/company/RecruiterVerificationDocumentsScreen';
import CompanyVerificationStatusScreen from '../modules/recruiter/company/CompanyVerificationStatusScreen';
import RecruiterDashboardScreen from '../modules/recruiter/dashboard/RecruiterDashboardScreen';
import RecruiterInterviewsScreen from '../modules/recruiter/interviews/RecruiterInterviewsScreen';
import ScheduleInterviewScreen from '../modules/recruiter/interviews/ScheduleInterviewScreen';
import MyJobsScreen from '../modules/recruiter/jobs/MyJobsScreen';
import PostJobScreen from '../modules/recruiter/jobs/PostJobScreen';
import ShortlistScreen from '../modules/recruiter/shortlist/ShortlistScreen';
import { useSyncPendingCompany } from '../modules/recruiter/hooks/useSyncPendingCompany';
import SubscriptionScreen from '../modules/recruiter/subscription/SubscriptionScreen';
import SubscriptionEnquiryScreen from '../modules/recruiter/subscription/SubscriptionEnquiryScreen';
import RaiseComplaintScreen from '../modules/shared/complaints/RaiseComplaintScreen';
import NotificationsScreen from '../modules/shared/notifications/NotificationsScreen';
import SettingsScreen from '../modules/shared/settings/SettingsScreen';
import AccountScreen from '../modules/shared/account/AccountScreen';
import ChangePasswordScreen from '../modules/shared/account/ChangePasswordScreen';
import CareerPreferencesScreen from '../modules/candidate/settings/CareerPreferencesScreen';
import CommunicationPrivacyScreen from '../modules/candidate/settings/CommunicationPrivacyScreen';
import BlockedJobSeekersScreen from '../modules/recruiter/settings/BlockedJobSeekersScreen';
import { BriefcaseBusiness, Building2, LayoutDashboard, Users } from 'lucide-react-native';
import { tabOptions, useTabScreenOptions } from './tabBarOptions';
import { RecruiterStackParamList, RecruiterTabParamList } from './types';
import { useThemeMode } from '../theme/ThemeMode';

const Tab = createBottomTabNavigator<RecruiterTabParamList>();
const Stack = createNativeStackNavigator<RecruiterStackParamList>();

function RecruiterTabs() {
  const tabScreenOptions = useTabScreenOptions();
  const { isDark, palette } = useThemeMode();
  const tabs = (
    <Tab.Navigator
      screenOptions={{
        ...tabScreenOptions,
        sceneStyle: { backgroundColor: 'transparent' },
      }}>
      <Tab.Screen
        name="RecruiterDashboard"
        component={RecruiterDashboardScreen}
        options={tabOptions('Dashboard', LayoutDashboard)}
      />
      <Tab.Screen name="MyJobs" component={MyJobsScreen} options={tabOptions('Jobs', BriefcaseBusiness)} />
      <Tab.Screen
        name="Applications"
        component={ApplicationsScreen}
        options={tabOptions('Applicants', Users)}
      />
      <Tab.Screen
        name="CompanyProfile"
        component={CompanyProfileScreen}
        options={tabOptions('Profile', Building2)}
      />
    </Tab.Navigator>
  );
  return isDark ? (
    <View style={[styles.tabsBackground, { backgroundColor: palette.background }]}>{tabs}</View>
  ) : (
    <ImageBackground
      source={require('../assets/illustrations/interview screen.png')}
      resizeMode="cover"
      style={styles.tabsBackground}>
      {tabs}
    </ImageBackground>
  );
}

export default function RecruiterNavigator() {
  useSyncPendingCompany();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="RecruiterTabs" component={RecruiterTabs} />
      <Stack.Screen name="CandidateSearch" component={CandidateSearchScreen} />
      <Stack.Screen name="PostJob" component={PostJobScreen} />
      <Stack.Screen name="ApplicantDetails" component={ApplicantDetailsScreen} />
      <Stack.Screen name="CandidateDetails" component={CandidateDetailsScreen} />
      <Stack.Screen name="Shortlist" component={ShortlistScreen} />
      <Stack.Screen name="ScheduleInterview" component={ScheduleInterviewScreen} />
      <Stack.Screen name="RecruiterInterviews" component={RecruiterInterviewsScreen} />
      <Stack.Screen name="EditCompany" component={EditCompanyScreen} />
      <Stack.Screen name="CompanyInformation" component={CompanyInformationScreen} />
      <Stack.Screen name="CompanyVerificationInfo" component={CompanyVerificationInfoScreen} />
      <Stack.Screen
        name="RecruiterVerificationDocuments"
        component={RecruiterVerificationDocumentsScreen}
      />
      <Stack.Screen
        name="CompanyVerificationStatus"
        component={CompanyVerificationStatusScreen}
      />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} />
      <Stack.Screen name="SubscriptionEnquiry" component={SubscriptionEnquiryScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Account" component={AccountScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="CareerPreferences" component={CareerPreferencesScreen} />
      <Stack.Screen name="CommunicationPrivacy" component={CommunicationPrivacyScreen} />
      <Stack.Screen name="BlockedCompanies" component={BlockedJobSeekersScreen} />
      <Stack.Screen name="RaiseComplaint" component={RaiseComplaintScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabsBackground: { flex: 1 },
});

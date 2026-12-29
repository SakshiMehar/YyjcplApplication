import React from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Mail, Smartphone, User as UserIcon } from 'lucide-react-native';
import { AppButton, AppInput, AppText, PasswordInput } from '../../../components/common';
import Pressable from '../../../components/common/InteractivePressable';
import { APP_NAME } from '../../../constants/app';
import { toApiRole, USER_ROLES } from '../../../constants/roles';
import { AuthScreenProps } from '../../../navigation/types';
import { saveAuthSession, savePendingCompany } from '../../../services/secureStorage';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { setCredentials } from '../../../store/slices/authSlice';
import { useCountdown } from '../../../hooks/useCountdown';
import { colors, radius, scale, sizes, spacing, vs } from '../../../theme';
import {
  useRegisterMutation,
  useResendRegistrationEmailMutation,
  useVerifyRegistrationEmailMutation,
} from '../api/authApi';
import AuthFormLayout from '../components/AuthFormLayout';
import AuthHeader from '../components/AuthHeader';
import { RegisterForm, recruiterRegisterSchema, registerSchema } from '../schemas/auth.schema';

const iconProps = { size: sizes.iconSm, color: colors.textMuted };

/** Readable message from an RTK Query error returned by the register API. */
function registerErrorMessage(error: unknown): string {
  const e = error as { status?: number | string; data?: unknown };
  if (e?.status === 'FETCH_ERROR' || e?.status === 'TIMEOUT_ERROR') {
    return "Can't reach the server. Check your internet connection and try again.";
  }

  const messages: string[] = [];
  const collect = (value: unknown, depth = 0) => {
    if (depth > 3 || value == null) return;
    if (typeof value === 'string') {
      const text = value.trim();
      if (!text) return;
      try {
        const parsed: unknown = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          collect(parsed, depth + 1);
          return;
        }
      } catch {
        // Plain text backend error.
      }
      if (!messages.includes(text)) messages.push(text);
      return;
    }
    if (Array.isArray(value)) {
      value.slice(0, 8).forEach(item => collect(item, depth + 1));
      return;
    }
    if (typeof value !== 'object') return;
    const record = value as Record<string, unknown>;
    ['message', 'detail', 'title', 'error', 'errors', 'fieldErrors', 'validationErrors', 'violations', 'issues', 'data', 'cause']
      .forEach(key => {
        const nestedValue = record[key];
        collect(nestedValue, depth + 1);
        if (['errors', 'fieldErrors', 'validationErrors', 'violations', 'issues'].includes(key) &&
            nestedValue && typeof nestedValue === 'object' && !Array.isArray(nestedValue)) {
          Object.values(nestedValue as Record<string, unknown>).forEach(item => collect(item, depth + 2));
        }
      });
  };
  collect(e?.data);
  const usefulMessage = messages.find(message => !/^(bad request|internal server error|validation failed|forbidden|unauthorized|not found)$/i.test(message));
  if (usefulMessage) return usefulMessage;

  if (e?.status === 403) return 'The server refused to create this account. Registration may be blocked by the live server; please contact support.';
  if (e?.status === 404) return 'The account registration service was not found on the configured server. Please contact support.';
  if (e?.status === 401) return 'The server did not authorize account registration. Please contact support.';
  if (e?.status === 409) return 'An account with this email or mobile number already exists. Try logging in or use different details.';
  if (e?.status === 400 || e?.status === 422) return 'The server rejected the registration details. Check the email, 10-digit mobile number, password, and company name.';
  if (typeof e?.status === 'number' && e.status >= 500) return 'The server could not create the account right now. Please try again later.';
  return 'Please check your details and try again.';
}

/** Create Account – POST /api/auth/register → 201 → back to Login. */
export default function RegisterScreen({ navigation }: AuthScreenProps<'Register'>) {
  const role = useAppSelector(s => s.auth.selectedRole) ?? USER_ROLES.CANDIDATE;
  const dispatch = useAppDispatch();
  const isRecruiter = role === USER_ROLES.RECRUITER;
  const [register, { isLoading }] = useRegisterMutation();
  const [verifyRegistrationEmail, { isLoading: isVerifying }] = useVerifyRegistrationEmailMutation();
  const [resendRegistrationEmail, { isLoading: isResending }] = useResendRegistrationEmailMutation();
  const [verificationVisible, setVerificationVisible] = React.useState(false);
  const [pendingEmail, setPendingEmail] = React.useState('');
  const [otp, setOtp] = React.useState('');
  const [otpError, setOtpError] = React.useState<string>();
  const { label: resendLabel, isDone: canResend, restart: restartResendCooldown } = useCountdown(60);

  const { control, handleSubmit } = useForm<RegisterForm>({
    resolver: zodResolver(isRecruiter ? recruiterRegisterSchema : registerSchema),
    defaultValues: { fullName: '', companyName: '', phone: '', email: '', password: '' },
  });

  const handleVerifyEmail = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setOtpError('Enter the 6-digit code sent to your email.');
      return;
    }
    setOtpError(undefined);
    try {
      const { token, user, accountBlocked } = await verifyRegistrationEmail({
        email: pendingEmail,
        otp,
      }).unwrap();
      if (accountBlocked || user.isBlocked) {
        throw { data: { message: 'This account is blocked. Contact support for help.' } };
      }
      if (!token) {
        throw { data: { message: 'Verification succeeded, but the server did not return a login token.' } };
      }
      await saveAuthSession(token, user);
      setVerificationVisible(false);
      Alert.alert(
        'Account created',
        'Your email is verified and your account is ready.',
        [{ text: 'Continue', onPress: () => dispatch(setCredentials({ token, user })) }],
        { cancelable: false },
      );
    } catch (error) {
      setOtpError(registerErrorMessage(error));
    }
  };

  const handleResendEmailOtp = async () => {
    try {
      await resendRegistrationEmail({ email: pendingEmail }).unwrap();
      setOtp('');
      setOtpError(undefined);
      restartResendCooldown();
    } catch (error) {
      Alert.alert('Could not resend code', registerErrorMessage(error));
    }
  };

  const onSubmit = handleSubmit(async values => {
    try {
      const user = await register({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        mobile: values.phone,
        password: values.password,
        role: toApiRole(role),
        companyName: isRecruiter ? values.companyName.trim() : null,
      }).unwrap();

      // sent to PUT /api/recruiter/profile after the first login (no token yet)
      if (isRecruiter) {
        await savePendingCompany(values.phone, values.companyName.trim()).catch(() => {});
      }

      setPendingEmail(user.email || values.email.trim());
      setOtp('');
      setOtpError(undefined);
      restartResendCooldown();
      setVerificationVisible(true);
    } catch (e) {
      const status = (e as { status?: number })?.status;
      if (status === 409) {
        Alert.alert('Account already exists', registerErrorMessage(e), [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Login', onPress: () => navigation.popTo('Login') },
        ]);
      } else {
        Alert.alert('Could not create account', registerErrorMessage(e));
      }
    }
  });

  return (
    <>
    <AuthFormLayout>
      <AuthHeader title="Create Account" subtitle={`Join ${APP_NAME} today`} align="left" />

      {/* chosen role, with a way back to change it */}
      <View style={styles.roleRow}>
        <View style={styles.roleChip}>
          <AppText variant="caption" color="primary" style={styles.roleText}>
            {isRecruiter ? 'Recruiter' : 'Job Seeker'}
          </AppText>
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={scale(8)}>
          <AppText variant="caption" color="textSecondary" style={styles.change}>
            Change
          </AppText>
        </Pressable>
      </View>

      <Controller
        control={control}
        name="fullName"
        render={({ field: { value, onChange, onBlur }, fieldState }) => (
          <AppInput
            placeholder="Full Name"
            autoCapitalize="words"
            textContentType="name"
            autoComplete="name"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={fieldState.error?.message}
            leftElement={<UserIcon {...iconProps} />}
          />
        )}
      />
      {isRecruiter ? (
        <Controller
          control={control}
          name="companyName"
          render={({ field: { value, onChange, onBlur }, fieldState }) => (
            <AppInput
              placeholder="Company Name"
              autoCapitalize="words"
              textContentType="organizationName"
              autoComplete="organization"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={fieldState.error?.message}
              leftElement={<Building2 {...iconProps} />}
            />
          )}
        />
      ) : null}
      <Controller
        control={control}
        name="phone"
        render={({ field: { value, onChange, onBlur }, fieldState }) => (
          <AppInput
            placeholder="Mobile Number"
            keyboardType="number-pad"
            maxLength={10}
            textContentType="telephoneNumber"
            autoComplete="tel"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={fieldState.error?.message}
            leftElement={<Smartphone {...iconProps} />}
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field: { value, onChange, onBlur }, fieldState }) => (
          <AppInput
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            autoComplete="email"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={fieldState.error?.message}
            leftElement={<Mail {...iconProps} />}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field: { value, onChange, onBlur }, fieldState }) => (
          <PasswordInput
            placeholder="Password"
            textContentType="newPassword"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={fieldState.error?.message}
            hint="Password must have at least 8 characters, one capital letter, one small letter, one number, and one special character."
          />
        )}
      />

      <AppButton title="Sign Up" onPress={onSubmit} loading={isLoading} style={styles.cta} />

      <View style={styles.loginRow}>
        <AppText color="textSecondary">Already have an account? </AppText>
        <Pressable onPress={() => navigation.popTo('Login')} hitSlop={scale(8)}>
          <AppText variant="bodyBold" color="primary">
            Login
          </AppText>
        </Pressable>
      </View>
    </AuthFormLayout>
    <Modal
      visible={verificationVisible || isLoading}
      transparent
      animationType="fade"
      onRequestClose={() => {}}>
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalKeyboardWrap}>
          <View style={styles.verificationModal}>
            {isLoading ? (
              <View style={styles.creatingState}>
                <ActivityIndicator size="large" color={colors.primary} />
                <AppText variant="h3" align="center">Creating your account…</AppText>
              </View>
            ) : (
              <>
                <AppText variant="h3" align="center">
                  {isRecruiter ? 'Verify your recruiter email' : 'Verify your email'}
                </AppText>
                <AppText variant="body" color="textSecondary" align="center" style={styles.modalDescription}>
                  Enter the 6-digit code sent to{'\n'}
                  <AppText variant="bodyBold" color="text">{pendingEmail}</AppText>
                  {'\n'}The code expires in 10 minutes.
                </AppText>
                <TextInput
                  value={otp}
                  onChangeText={value => {
                    setOtp(value.replace(/\D/g, '').slice(0, 6));
                    if (otpError) setOtpError(undefined);
                  }}
                  placeholder="Enter 6-digit OTP"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="sms-otp"
                  maxLength={6}
                  autoFocus={verificationVisible}
                  editable={!isVerifying}
                  accessibilityLabel="Email verification code"
                  style={styles.otpTextInput}
                />
                {otpError ? (
                  <AppText variant="caption" color="danger" align="center">{otpError}</AppText>
                ) : null}
                <View style={styles.resendRow}>
                  {canResend ? (
                    <Pressable onPress={handleResendEmailOtp} disabled={isResending || isVerifying}>
                      <AppText variant="bodyBold" color="primary">
                        {isResending ? 'Sending…' : 'Resend code'}
                      </AppText>
                    </Pressable>
                  ) : (
                    <AppText color="textSecondary">
                      Resend code in <AppText variant="bodyBold" color="primary">{resendLabel}</AppText>
                    </AppText>
                  )}
                </View>
                <AppButton
                  title={isRecruiter ? 'Verify & create recruiter account' : 'Verify & create account'}
                  onPress={handleVerifyEmail}
                  loading={isVerifying}
                  disabled={otp.length !== 6 || !pendingEmail}
                  style={styles.modalButton}
                />
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: -vs(14),
    marginBottom: vs(20),
  },
  roleChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: vs(4),
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  roleText: { fontWeight: '600' },
  change: { textDecorationLine: 'underline' },
  cta: { marginTop: vs(8) },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalKeyboardWrap: { width: '100%', maxWidth: scale(440) },
  verificationModal: {
    width: '100%',
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: vs(16),
  },
  creatingState: { minHeight: vs(130), alignItems: 'center', justifyContent: 'center', gap: vs(18) },
  modalDescription: { lineHeight: vs(22) },
  otpTextInput: {
    height: vs(52),
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    fontSize: 18,
    letterSpacing: 3,
    color: colors.text,
    backgroundColor: colors.surface,
    textAlign: 'center',
  },
  resendRow: { alignItems: 'center', minHeight: vs(24) },
  modalButton: { marginTop: vs(2) },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: vs(24),
  },
});

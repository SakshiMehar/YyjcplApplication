import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Pdf from 'react-native-pdf';
import {
  CheckCircle2,
  FileText,
  X,
} from 'lucide-react-native';
import {
  errorCodes,
  isErrorWithCode,
  pick,
  types,
} from '@react-native-documents/picker';
import type { DocumentPickerResponse } from '@react-native-documents/picker';
import { AppButton, AppText, Card } from '../../../components/common';
import InteractivePressable from '../../../components/common/InteractivePressable';
import ScreenLayout from '../../../layout/ScreenLayout';
import { RecruiterScreenProps } from '../../../navigation/types';
import { useAppSelector } from '../../../store/hooks';
import { ENV } from '../../../config/env';
import { colors, radius, scale, spacing, vs } from '../../../theme';
import {
  RecruiterVerificationDocument,
  RecruiterVerificationDocumentType,
  useGetRecruiterVerificationDocumentsQuery,
  useUploadRecruiterVerificationDocumentMutation,
} from '../api/recruiterApi';

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;

const DOCUMENTS: Array<{
  type: RecruiterVerificationDocumentType;
  title: string;
  description: string;
}> = [
  { type: 'GST', title: 'GST Certificate', description: 'Company GST registration certificate' },
  {
    type: 'INCORPORATION_CERTIFICATE',
    title: 'Incorporation Certificate',
    description: 'Certificate of company incorporation',
  },
  { type: 'UDYAM_AADHAAR', title: 'Udyam Aadhaar', description: 'Udyam registration certificate' },
  { type: 'COMPANY_PAN', title: 'Company PAN Card', description: 'PAN card issued to the company' },
];

function formatDate(value?: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? undefined
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function resolveDocumentUrl(url: string): string {
  return new URL(url, ENV.API_BASE_URL).toString();
}

function getUploadError(error: unknown): string {
  const response = error as { status?: string | number; data?: { message?: string; error?: string } };
  if (response.data?.message || response.data?.error) {
    return response.data.message ?? response.data.error ?? 'Please try again.';
  }
  if (response.status === 'FETCH_ERROR' || response.status === 'TIMEOUT_ERROR') {
    return 'Could not connect to the server. Check your connection and try again.';
  }
  return 'Please try again.';
}

export default function RecruiterVerificationDocumentsScreen({
  navigation,
}: RecruiterScreenProps<'RecruiterVerificationDocuments'>) {
  const token = useAppSelector(state => state.auth.token);
  const {
    data: documents = [],
    isLoading,
    isError,
    refetch,
  } = useGetRecruiterVerificationDocumentsQuery();
  const [uploadDocument] = useUploadRecruiterVerificationDocumentMutation();
  const [uploadingDocumentType, setUploadingDocumentType] =
    useState<RecruiterVerificationDocumentType | null>(null);
  const [activeDocument, setActiveDocument] =
    useState<RecruiterVerificationDocument | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const documentByType = useMemo(
    () => new Map(documents.map(document => [document.documentType, document])),
    [documents],
  );
  const uploadedCount = documents.filter(document => document.uploaded).length;
  const progressPercent = 67;

  const handleUpload = async (documentType: RecruiterVerificationDocumentType) => {
    if (uploadingDocumentType) return;
    setUploadingDocumentType(documentType);
    try {
      const [file] = await pick({ type: [types.pdf] });
      if (!file) return;

      const hasPdfExtension = file.name?.toLowerCase().endsWith('.pdf') === true;
      const hasPdfMime = !file.type || file.type === 'application/pdf';
      if (!file.hasRequestedType || !hasPdfExtension || !hasPdfMime) {
        Alert.alert('PDF required', 'Please select a PDF file for this document.');
        return;
      }
      if (typeof file.size === 'number' && file.size > MAX_PDF_SIZE_BYTES) {
        Alert.alert('File too large', 'Each verification PDF must be 10 MB or smaller.');
        return;
      }

      const formData = new FormData();
      formData.append('documentType', documentType);
      formData.append(
        'file',
        {
          uri: file.uri,
          name: file.name ?? `${documentType.toLowerCase()}.pdf`,
          type: 'application/pdf',
        } as unknown as Blob,
      );
      await uploadDocument({ documentType, formData }).unwrap();
      Alert.alert('Document uploaded', 'Your verification document was uploaded successfully.');
    } catch (error) {
      if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) return;
      Alert.alert('Upload failed', getUploadError(error));
    } finally {
      setUploadingDocumentType(null);
    }
  };

  const handleView = (document: RecruiterVerificationDocument) => {
    if (!document.downloadUrl) {
      Alert.alert('Document unavailable', 'The server did not provide a download link.');
      return;
    }
    setPdfError(null);
    setPdfLoading(true);
    setActiveDocument(document);
  };

  const pdfUrl = activeDocument?.downloadUrl
    ? resolveDocumentUrl(activeDocument.downloadUrl)
    : undefined;
  const pdfSource = pdfUrl
    ? {
        uri: pdfUrl,
        cache: false,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(pdfUrl.includes('ngrok') ? { 'ngrok-skip-browser-warning': 'true' } : {}),
        },
      }
    : undefined;

  return (
    <ScreenLayout
      title="Business Documents"
      showBack
      scroll
      padded
      footer={
        !isLoading && !isError ? (
          <AppButton
            title="Review & continue"
            style={styles.footerButton}
            onPress={() => {
              if (uploadedCount < DOCUMENTS.length) {
                const remaining = DOCUMENTS.length - uploadedCount;
                Alert.alert(
                  'Documents still needed',
                  `Upload the remaining ${remaining} required PDF${remaining === 1 ? '' : 's'} to complete your company verification.`,
                );
                return;
              }
              navigation.navigate('CompanyVerificationStatus');
            }}
          />
        ) : undefined
      }>
      {!isLoading && !isError ? (
        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <AppText variant="bodyBold">Step 2 of 3</AppText>
            <AppText variant="bodyBold" color="textSecondary">{uploadedCount} of 4 uploaded</AppText>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <AppText color="textSecondary">Loading verification documents…</AppText>
        </View>
      ) : isError ? (
        <Card>
          <AppText variant="bodyBold">Could not load documents</AppText>
          <AppText color="textSecondary" style={styles.errorCopy}>
            Check your connection and try again.
          </AppText>
          <AppButton title="Try again" variant="outline" onPress={() => refetch()} />
        </Card>
      ) : (
        DOCUMENTS.map(item => {
          const document = documentByType.get(item.type);
          const uploaded = document?.uploaded === true;
          const uploadedDate = formatDate(document?.uploadedAt);
          return (
            <Card key={item.type} style={styles.documentCard}>
              <View style={styles.documentHeading}>
                <View style={[styles.fileIcon, uploaded && styles.fileIconUploaded]}>
                  {uploaded ? (
                    <CheckCircle2 size={scale(22)} color={colors.success} />
                  ) : (
                    <FileText size={scale(22)} color={colors.primary} />
                  )}
                </View>
                <View style={styles.documentInfo}>
                  <AppText variant="bodyBold">{item.title}</AppText>
                  <AppText
                    variant="caption"
                    color="textSecondary"
                    style={styles.description}
                    numberOfLines={1}>
                    {item.description}
                  </AppText>
                </View>
                <View style={[styles.status, uploaded ? styles.statusUploaded : styles.statusPending]}>
                  <AppText variant="caption" style={uploaded ? styles.statusTextUploaded : styles.statusTextPending}>
                    {uploaded ? 'Complete' : 'Pending'}
                  </AppText>
                </View>
              </View>

              {uploaded ? (
                <View style={styles.uploadedMeta}>
                  <AppText variant="caption" color="textSecondary" numberOfLines={1}>
                    {document?.fileName ?? 'PDF document'}
                  </AppText>
                  {uploadedDate ? (
                    <AppText variant="caption" color="textMuted">Uploaded {uploadedDate}</AppText>
                  ) : null}
                </View>
              ) : null}

              <View style={styles.actions}>
                {uploaded && document?.downloadUrl ? (
                  <AppButton
                    title="View document"
                    variant="outline"
                    onPress={() => handleView(document)}
                    style={styles.actionButton}
                  />
                ) : null}
                <AppButton
                  title={uploaded ? 'Replace PDF' : 'Upload PDF'}
                  onPress={() => handleUpload(item.type)}
                  loading={uploadingDocumentType === item.type}
                  disabled={uploadingDocumentType !== null && uploadingDocumentType !== item.type}
                  style={styles.actionButton}
                />
              </View>
            </Card>
          );
        })
      )}

      <Modal
        visible={activeDocument !== null}
        animationType="slide"
        onRequestClose={() => setActiveDocument(null)}>
        <View style={styles.viewer}>
          <View style={styles.viewerHeader}>
            <AppText variant="bodyBold" numberOfLines={1} style={styles.viewerTitle}>
              {activeDocument?.fileName ?? 'Verification document'}
            </AppText>
            <InteractivePressable
              onPress={() => setActiveDocument(null)}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close document">
              <X size={scale(22)} color={colors.text} />
            </InteractivePressable>
          </View>
          {pdfError ? (
            <View style={styles.pdfError}>
              <FileText size={scale(32)} color={colors.danger} />
              <AppText variant="bodyBold">Could not open this PDF</AppText>
              <AppText variant="caption" color="textSecondary" style={styles.pdfErrorCopy}>
                {pdfError}
              </AppText>
              <AppButton title="Close" variant="outline" onPress={() => setActiveDocument(null)} />
            </View>
          ) : pdfSource ? (
            <Pdf
              source={pdfSource}
              style={styles.pdf}
              trustAllCerts={false}
              renderActivityIndicator={() => <ActivityIndicator size="large" color={colors.primary} />}
              onLoadComplete={() => setPdfLoading(false)}
              onError={error => {
                setPdfLoading(false);
                setPdfError(error.message || 'Check your connection and try again.');
              }}
            />
          ) : null}
          {pdfLoading && !pdfError ? (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : null}
        </View>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  progressSection: { marginBottom: spacing.md },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(6),
  },
  progressTrack: {
    height: vs(7),
    borderRadius: radius.pill,
    backgroundColor: '#E9E7E7',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  loadingState: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  errorCopy: { marginTop: spacing.sm, marginBottom: spacing.lg },
  documentCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderColor: '#E6E2DF',
    borderRadius: scale(14),
  },
  documentHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  fileIcon: {
    width: scale(38),
    height: scale(38),
    borderRadius: scale(9),
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileIconUploaded: { backgroundColor: '#E8F7EE' },
  documentInfo: { flex: 1 },
  description: { marginTop: vs(2) },
  status: { paddingHorizontal: spacing.sm, paddingVertical: vs(3), borderRadius: radius.pill },
  statusUploaded: { backgroundColor: '#E8F7EE' },
  statusPending: { backgroundColor: colors.primaryLight },
  statusTextUploaded: { color: colors.success, fontWeight: '700' },
  statusTextPending: { color: colors.primaryDark, fontWeight: '700' },
  uploadedMeta: { marginTop: spacing.sm, gap: vs(2) },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  actionButton: { flex: 1, height: vs(40), paddingHorizontal: spacing.md },
  footerButton: { height: vs(42), paddingHorizontal: spacing.md },
  viewer: { flex: 1, backgroundColor: colors.background },
  viewerHeader: {
    minHeight: scale(56),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  viewerTitle: { flex: 1 },
  closeButton: { width: scale(40), height: scale(40), alignItems: 'center', justifyContent: 'center' },
  pdf: { flex: 1, width: '100%' },
  pdfError: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  pdfErrorCopy: { textAlign: 'center' },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    top: scale(56),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});

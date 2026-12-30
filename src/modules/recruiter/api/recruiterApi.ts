import type { FetchBaseQueryMeta } from '@reduxjs/toolkit/query';
import { baseApi } from '../../../store/api/baseApi';
import { logApi } from '../../../utils/apiLogger';
import { ApplicationStatus } from '../../../constants/applicationStatus';
import {
  CandidateProfile,
  Company,
  ID,
  Interview,
  InterviewMode,
  Job,
  JobApplication,
  Paginated,
  SubscriptionPlan,
  User,
} from '../../../types/models';

export type CandidateSearchParams = {
  q?: string;
  skills?: string;
  location?: string;
  minExperience?: number;
  page?: number;
};

export type CandidateSearchResult = Pick<User, 'id' | 'name' | 'avatarUrl'> &
  Pick<CandidateProfile, 'headline' | 'location' | 'skills'>;

export type RecruiterSearchType = 'JOBS' | 'APPLICANTS' | 'SHORTLISTED';
export type RecruiterSearchParams = { type: RecruiterSearchType; keyword?: string };
export type RecruiterSearchRecord = Record<string, unknown>;

export type RecruiterPlan = SubscriptionPlan & {
  code: string;
  applicationLimit?: number;
  active?: boolean;
  activeJobs?: number;
  remainingJobSlots?: number;
  startsAt?: string;
  expiresAt?: string;
};

export type RecruiterCurrentPlan = {
  planCode: string;
  planName: string;
  status?: string;
  startsAt?: string;
  expiresAt?: string;
  activeJobCount?: number;
  remainingJobSlots?: number;
  jobPostLimit?: number;
};

function recordOf(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function numberOf(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function unwrapData(value: unknown): unknown {
  let current = value;
  for (let depth = 0; depth < 4; depth += 1) {
    const record = recordOf(current);
    if (!record) break;
    const next = record.data ?? record.plans ?? record.items ?? record.content;
    if (next === undefined || next === current) break;
    current = next;
  }
  return current;
}

export function normalizeRecruiterPlans(response: unknown): RecruiterPlan[] {
  const unwrapped = unwrapData(response);
  if (!Array.isArray(unwrapped)) return [];
  return unwrapped.flatMap(item => {
    const row = recordOf(item);
    if (!row) return [];
    const rawPlan = row.plan;
    const planRecord = recordOf(rawPlan);
    const rawCode = String(row.code ?? row.planCode ?? planRecord?.code ?? planRecord?.name ?? rawPlan ?? row.id ?? row.name ?? '').trim();
    if (!rawCode) return [];
    const code = rawCode.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    const name = String(row.name ?? row.displayName ?? planRecord?.name ?? code.replaceAll('_', ' '));
    const features = Array.isArray(row.features)
      ? row.features.map(String)
      : [];
    return [{
      id: String(row.id ?? code),
      code,
      name,
      price: numberOf(row.price ?? row.priceInr ?? row.amount),
      durationDays: numberOf(row.durationDays ?? row.validityDays ?? row.duration),
      jobPostLimit: numberOf(row.jobPostLimit ?? row.activeJobLimit ?? row.jobPostingLimit),
      candidateSearchLimit: numberOf(row.candidateSearchLimit ?? row.candidateProfileLimit ?? row.profileLimit),
      applicationLimit: row.applicationLimit === undefined ? undefined : numberOf(row.applicationLimit),
      active: typeof row.active === 'boolean' ? row.active : undefined,
      activeJobs: row.activeJobs === undefined ? undefined : numberOf(row.activeJobs),
      remainingJobSlots: row.remainingJobSlots === undefined ? undefined : numberOf(row.remainingJobSlots),
      startsAt: row.startedAt ? String(row.startedAt) : undefined,
      expiresAt: row.expiresAt ? String(row.expiresAt) : undefined,
      features,
    }];
  });
}

export function normalizeRecruiterCurrentPlan(response: unknown): RecruiterCurrentPlan | undefined {
  let row = recordOf(unwrapData(response));
  if (!row) return undefined;
  row = recordOf(row.currentPlan ?? row.subscription ?? row.planDetails) ?? row;
  const planValue = row.planCode ?? row.plan ?? row.code ?? row.name;
  const planRecord = recordOf(planValue);
  const planCode = String(planRecord?.code ?? planRecord?.name ?? planValue ?? '').trim();
  if (!planCode) return undefined;
  return {
    planCode: planCode.toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
    planName: String(row.planName ?? planRecord?.name ?? planCode.replaceAll('_', ' ')),
    status: row.status === undefined ? undefined : String(row.status),
    startsAt: row.startsAt ?? row.startedAt ? String(row.startsAt ?? row.startedAt) : undefined,
    expiresAt: row.expiresAt ?? row.expiryDate ? String(row.expiresAt ?? row.expiryDate) : undefined,
    activeJobCount: row.activeJobCount === undefined && row.activeJobs === undefined
      ? undefined
      : numberOf(row.activeJobCount ?? row.activeJobs),
    remainingJobSlots: row.remainingJobSlots === undefined && row.remainingSlots === undefined
      ? undefined
      : numberOf(row.remainingJobSlots ?? row.remainingSlots),
    jobPostLimit: row.jobPostLimit === undefined && row.activeJobLimit === undefined && row.jobPostingLimit === undefined
      ? undefined
      : numberOf(row.jobPostLimit ?? row.activeJobLimit ?? row.jobPostingLimit),
  };
}

export function normalizeRecruiterSearch(response: unknown): RecruiterSearchRecord[] {
  let current: unknown = response;
  const collectionKeys = ['items', 'results', 'jobs', 'applicants', 'shortlisted', 'content'];
  for (let depth = 0; depth < 5; depth += 1) {
    if (Array.isArray(current)) {
      return current.flatMap(item => {
        const record = asProfileRecord(item);
        if (!record) return [];
        const nested = asProfileRecord(record.job) ?? asProfileRecord(record.application) ?? asProfileRecord(record.candidate);
        return [nested ? { ...record, ...nested } : record];
      });
    }
    const record = asProfileRecord(current);
    if (!record) return [];
    const collection = collectionKeys.map(key => record[key]).find(Array.isArray);
    if (collection) {
      current = collection;
      continue;
    }
    current = record.data ?? record.response;
  }
  return [];
}

/** Body of PUT /api/recruiter/profile – the signed-in recruiter's company profile. */
export type RecruiterProfileBody = {
  companyName: string;
  companyWebsite?: string;
  companyIndustry?: string;
  companyDescription?: string;
  companyLocation?: string;
  profilePictureUrl?: string;
};

/** Response of GET /api/recruiter/profile */
export type RecruiterProfile = {
  companyName?: string;
  companyWebsite?: string;
  companyIndustry?: string;
  companyDescription?: string;
  companyLocation?: string;
  profilePictureUrl?: string;
  verificationComplete?: boolean;
  verified?: boolean;
  reviewStatus?: string;
};

export const recruiterVerificationDocumentTypes = [
  'GST',
  'INCORPORATION_CERTIFICATE',
  'UDYAM_AADHAAR',
  'COMPANY_PAN',
] as const;

export type RecruiterVerificationDocumentType =
  (typeof recruiterVerificationDocumentTypes)[number];

export type RecruiterVerificationDocument = {
  documentType: RecruiterVerificationDocumentType;
  uploaded: boolean;
  fileName?: string;
  uploadedAt?: string;
  downloadUrl?: string;
};

export function normalizeRecruiterVerificationDocuments(
  response: unknown,
): RecruiterVerificationDocument[] {
  let current: unknown = response;
  for (let depth = 0; depth < 4; depth += 1) {
    if (Array.isArray(current)) break;
    const record = asProfileRecord(current);
    if (!record) break;
    current = record.documents ?? record.items ?? record.data;
  }

  const records = Array.isArray(current) ? current : [];
  const byType = new Map<RecruiterVerificationDocumentType, RecruiterVerificationDocument>();
  for (const raw of records) {
    const record = asProfileRecord(raw);
    if (!record) continue;
    const rawType = record.documentType ?? record.type;
    if (!recruiterVerificationDocumentTypes.includes(rawType as RecruiterVerificationDocumentType)) continue;
    const documentType = rawType as RecruiterVerificationDocumentType;
    byType.set(documentType, {
      documentType,
      uploaded: record.uploaded === true || Boolean(record.downloadUrl),
      fileName: typeof record.fileName === 'string' ? record.fileName : undefined,
      uploadedAt: typeof record.uploadedAt === 'string' ? record.uploadedAt : undefined,
      downloadUrl: typeof record.downloadUrl === 'string' ? record.downloadUrl : undefined,
    });
  }

  return recruiterVerificationDocumentTypes.map(documentType =>
    byType.get(documentType) ?? { documentType, uploaded: false },
  );
}

function asProfileRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function normalizeRecruiterProfile(response: unknown): RecruiterProfile {
  const record = asProfileRecord(response);
  if (!record) {
    throw new Error('Unexpected recruiter profile response.');
  }
  let current: Record<string, unknown> = record;
  let profile: Record<string, unknown> = { ...record };

  for (let depth = 0; depth < 4; depth += 1) {
    const nested: Record<string, unknown> | undefined =
      asProfileRecord(current.data) ??
      asProfileRecord(current.profile) ??
      asProfileRecord(current.recruiterProfile) ??
      asProfileRecord(current.companyProfile) ??
      asProfileRecord(current.company);
    if (!nested) break;
    profile = { ...profile, ...nested };
    current = nested;
  }

  const asText = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

  return {
    companyName: asText(profile.companyName),
    companyWebsite: asText(profile.companyWebsite),
    companyIndustry: asText(profile.companyIndustry),
    companyDescription: asText(profile.companyDescription),
    companyLocation: asText(profile.companyLocation),
    verificationComplete: profile.verificationComplete === true,
    verified: typeof profile.verified === 'boolean' ? profile.verified : undefined,
    reviewStatus: asText(profile.reviewStatus),
    profilePictureUrl: asText(
      profile.profilePictureUrl ??
        profile.profileImageUrl ??
        profile.companyLogoUrl ??
        profile.logoUrl ??
        profile.companyLogo ??
        profile.companyImageUrl ??
        profile.companyImage ??
        profile.logo ??
        profile.imageUrl ??
        profile.avatarUrl,
    ),
  };
}

function normalizeRecruiterCandidate(response: unknown): CandidateProfile & { user: User } {
  let current: Record<string, unknown> | undefined = asProfileRecord(response);
  if (!current) throw new Error('Unexpected candidate profile response.');
  let merged: Record<string, unknown> = {};

  for (let depth = 0; depth < 5 && current; depth += 1) {
    merged = { ...merged, ...current };
    const nested: Record<string, unknown> | undefined =
      asProfileRecord(current.data) ??
      asProfileRecord(current.candidate) ??
      asProfileRecord(current.profile) ??
      asProfileRecord(current.candidateProfile) ??
      asProfileRecord(current.jobSeekerProfile);
    if (!nested) break;
    current = nested;
  }

  return {
    ...(merged as unknown as CandidateProfile),
    user: (asProfileRecord(merged.user) ?? {}) as unknown as User,
  };
}

export type RecruiterJob = {
  id: ID;
  companyName: string;
  role: string;
  salary: string;
  experience: string;
  candidateVacancies: number;
  location: string;
  approvalStatus?: Job['approvalStatus'];
  /** Lifecycle status set by the recruiter, e.g. ACTIVE or EXPIRED. */
  status?: string;
  postedAt?: string;
};

export type RecruiterJobBody = {
  companyName: string;
  role: string;
  salary: string;
  experience: string;
  candidateVacancies: number;
  location: string;
};

export type InterviewModeBackend = 'ONLINE' | 'OFFLINE' | 'PHONE';
export type InterviewModeApi = 'Online' | 'In Person' | 'Phone';

export type ApplicationInterviewBody = {
  interviewAt: string;           // DD-MM-YYYY hh:mm AM/PM
  mode: InterviewModeApi;
  details: string;
};

export type ApplicationInterviewResponse = {
  interviewAt: string;
  mode: InterviewModeApi;
  details: string;
};

export type ApplicationResultBody = {
  result: 'SELECTED' | 'NOT_SELECTED';
  note?: string;
};

const httpStatus = (meta: unknown) => (meta as FetchBaseQueryMeta | undefined)?.response?.status;

/** Application shape returned by GET /api/recruiter/applications */
export type RecruiterApplication = {
  applicationId: number;
  jobId: number;
  jobSeekerId: number;
  applicantName?: string;   // name of the job seeker — ask backend to include this
  jobSeekerName?: string;   // alternate field name the backend might use
  status: string;
  appliedAt: string;
  interviewAt?: string;
  interview?: ApplicationInterviewResponse;
  interviewDetails?: ApplicationInterviewResponse;
  jobSeekerProfile: {
    name?: string;          // some backends include name here
    headline?: string;
    experience?: string;
    skills?: string;
    resumeUrl?: string;
    preferredLocation?: string;
    education?: string;
    certifications?: string;
    languages?: string;
    currentSalary?: string;
    expectedSalary?: string;
    preferredRole?: string;
    phone?: string;
    email?: string;
  };
  job?: {
    role?: string;
    companyName?: string;
    location?: string;
  };
};

function normalizeRecruiterJobs(raw: unknown): RecruiterJob[] {
  if (Array.isArray(raw)) {
    return raw as RecruiterJob[];
  }
  const body = raw as { items?: unknown; data?: unknown; jobs?: unknown };
  const list = body.items ?? body.data ?? body.jobs;
  return Array.isArray(list) ? (list as RecruiterJob[]) : [];
}

export type BlockedJobSeekerEntry = {
  targetUserId: number;
  targetRole: string;
  blocked: boolean;
  blockedAt: string;
  jobSeekerName?: string;
};

export const recruiterApi = baseApi.injectEndpoints({
  endpoints: build => ({
    /* Company */
    updateCompany: build.mutation<Company, Partial<Company>>({
      query: body => ({ url: '/recruiter/company', method: 'PUT', body }),
      invalidatesTags: ['Company'],
    }),
    /** GET /api/recruiter/profile */
    getRecruiterProfile: build.query<RecruiterProfile, void>({
      query: () => '/recruiter/profile',
      transformResponse: normalizeRecruiterProfile,
      providesTags: ['Company'],
    }),

    /** GET /api/recruiter/verification-documents */
    getRecruiterVerificationDocuments: build.query<RecruiterVerificationDocument[], void>({
      query: () => '/recruiter/verification-documents',
      transformResponse: normalizeRecruiterVerificationDocuments,
      providesTags: ['RecruiterVerificationDocuments'],
    }),

    /** POST /api/recruiter/verification-documents — multipart fields: documentType, file */
    uploadRecruiterVerificationDocument: build.mutation<
      unknown,
      { documentType: RecruiterVerificationDocumentType; formData: FormData }
    >({
      query: ({ formData }) => ({
        url: '/recruiter/verification-documents',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['RecruiterVerificationDocuments', 'Company'],
    }),

    /** POST /api/recruiter/profile-picture — multipart/form-data, field name: 'file' */
    uploadRecruiterProfilePicture: build.mutation<unknown, FormData>({
      query: formData => ({
        url: '/recruiter/profile-picture',
        method: 'POST',
        body: formData,
        // Do NOT set Content-Type — RN sets it with the correct multipart boundary automatically
      }),
      transformResponse: (res: unknown, meta) => {
        logApi('POST /api/recruiter/profile-picture', httpStatus(meta), res);
        return res;
      },
      transformErrorResponse: (err, meta) => {
        logApi('POST /api/recruiter/profile-picture (error)', httpStatus(meta) ?? err.status, err.data ?? err);
        return err;
      },
      invalidatesTags: ['Company'],
    }),

    /** Create or update the signed-in recruiter's company profile – PUT /api/recruiter/profile. */
    upsertRecruiterProfile: build.mutation<unknown, RecruiterProfileBody>({
      query: body => ({
        url: '/recruiter/profile',
        method: 'PUT',
        body,
        headers: { 'Content-Type': 'application/json' },
      }),
      transformResponse: (res: unknown, meta) => {
        logApi('PUT /api/recruiter/profile', httpStatus(meta), res);
        return res;
      },
      transformErrorResponse: (err, meta) => {
        logApi('PUT /api/recruiter/profile (error)', httpStatus(meta) ?? err.status, err.data ?? err);
        return err;
      },
      invalidatesTags: ['Company'],
    }),

    /* Jobs */
    getMyJobs: build.query<RecruiterJob[], { status?: string; page?: number } | void>({
      query: params => (params ? { url: '/recruiter/jobs', params } : { url: '/recruiter/jobs' }),
      transformResponse: (res: unknown, meta) => {
        logApi('GET /api/recruiter/jobs', httpStatus(meta), res);
        return normalizeRecruiterJobs(res);
      },
      transformErrorResponse: (err, meta) => {
        logApi('GET /api/recruiter/jobs (error)', httpStatus(meta) ?? err.status, err.data ?? err);
        return err;
      },
      providesTags: ['MyJobs'],
    }),
    createJob: build.mutation<RecruiterJob, RecruiterJobBody>({
      query: body => ({ url: '/recruiter/jobs', method: 'POST', body }),
      transformResponse: (res: RecruiterJob, meta) => {
        logApi('POST /api/recruiter/jobs', httpStatus(meta), res);
        return res;
      },
      transformErrorResponse: (err, meta) => {
        logApi('POST /api/recruiter/jobs (error)', httpStatus(meta) ?? err.status, err.data ?? err);
        return err;
      },
      invalidatesTags: ['MyJobs', 'Subscription'],
    }),
    updateJob: build.mutation<Job, { id: ID } & Partial<Job>>({
      query: ({ id, ...body }) => ({ url: `/recruiter/jobs/${id}`, method: 'PUT', body }),
      invalidatesTags: ['MyJobs'],
    }),
    /** PATCH /api/recruiter/jobs/{jobId}/status */
    updateJobStatus: build.mutation<RecruiterJob, { jobId: ID; status: 'EXPIRED' }>({
      query: ({ jobId, status }) => ({
        url: `/recruiter/jobs/${jobId}/status`,
        method: 'PATCH',
        body: { status },
        headers: { 'Content-Type': 'application/json' },
      }),
      invalidatesTags: ['MyJobs', 'Job', 'Subscription'],
    }),

    /* Dashboard counts */
    getJobsCount: build.query<number, void>({
      query: () => '/recruiter/jobs/count',
      transformResponse: (res: unknown, meta) => {
        logApi('GET /api/recruiter/jobs/count', httpStatus(meta), res);
        const r = res as { count?: number; total?: number } | number;
        return typeof r === 'number' ? r : (r?.count ?? r?.total ?? 0);
      },
      transformErrorResponse: (err, meta) => {
        logApi('GET /api/recruiter/jobs/count (error)', httpStatus(meta) ?? err.status, err.data ?? err);
        return err;
      },
      providesTags: ['MyJobs'],
    }),
    getActiveJobsCount: build.query<number, void>({
      query: () => '/recruiter/jobs/active/count',
      transformResponse: (res: unknown, meta) => {
        logApi('GET /api/recruiter/jobs/active/count', httpStatus(meta), res);
        const r = res as { count?: number; total?: number; activeCount?: number } | number;
        return typeof r === 'number' ? r : (r?.activeCount ?? r?.count ?? r?.total ?? 0);
      },
      transformErrorResponse: (err, meta) => {
        logApi('GET /api/recruiter/jobs/active/count (error)', httpStatus(meta) ?? err.status, err.data ?? err);
        return err;
      },
      providesTags: ['MyJobs'],
    }),
    getApplicationsCount: build.query<number, void>({
      query: () => '/recruiter/applications/count',
      transformResponse: (res: unknown, meta) => {
        logApi('GET /api/recruiter/applications/count', httpStatus(meta), res);
        const r = res as { count?: number; total?: number; metric?: string } | number;
        return typeof r === 'number' ? r : (r?.count ?? r?.total ?? 0);
      },
      transformErrorResponse: (err, meta) => {
        logApi('GET /api/recruiter/applications/count (error)', httpStatus(meta) ?? err.status, err.data ?? err);
        return err;
      },
      providesTags: ['Application'],
    }),
    getShortlistedCount: build.query<number, void>({
      query: () => '/recruiter/applications/shortlisted/count',
      transformResponse: (res: unknown, meta) => {
        logApi('GET /api/recruiter/applications/shortlisted/count', httpStatus(meta), res);
        const r = res as { count?: number; total?: number; metric?: string } | number;
        return typeof r === 'number' ? r : (r?.count ?? r?.total ?? 0);
      },
      transformErrorResponse: (err, meta) => {
        logApi('GET /api/recruiter/applications/shortlisted/count (error)', httpStatus(meta) ?? err.status, err.data ?? err);
        return err;
      },
      providesTags: ['Application', 'Shortlist'],
    }),

    /* Applications pipeline */
    getJobApplications: build.query<RecruiterApplication[], void>({
      query: () => '/recruiter/applications',
      transformResponse: (res: unknown) => {
        if (Array.isArray(res)) return res as RecruiterApplication[];
        const r = res as { items?: unknown; data?: unknown; applications?: unknown };
        const list = r.items ?? r.data ?? r.applications;
        return Array.isArray(list) ? (list as RecruiterApplication[]) : [];
      },
      providesTags: ['Application'],
    }),
    updateApplicationStatus: build.mutation<
      JobApplication,
      { id: ID; status: ApplicationStatus; note?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/recruiter/applications/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Application', 'Shortlist'],
    }),
    shortlistApplication: build.mutation<unknown, ID>({
      query: applicationId => ({
        url: `/recruiter/applications/${applicationId}/shortlist`,
        method: 'PUT',
      }),
      invalidatesTags: ['Application', 'Shortlist'],
    }),
    scheduleApplicationInterview: build.mutation<
      ApplicationInterviewResponse,
      { applicationId: ID } & ApplicationInterviewBody
    >({
      query: ({ applicationId, ...body }) => ({
        url: `/recruiter/applications/${applicationId}/interview`,
        method: 'PUT',
        body,
        headers: { 'Content-Type': 'application/json' },
      }),
      invalidatesTags: ['Application', 'Interview'],
    }),
    updateApplicationResult: build.mutation<
      unknown,
      { applicationId: ID } & ApplicationResultBody
    >({
      query: ({ applicationId, ...body }) => ({
        url: `/recruiter/applications/${applicationId}/result`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Application', 'Shortlist', 'Interview'],
    }),
    rejectApplication: build.mutation<
      unknown,
      { applicationId: ID; reason?: string }
    >({
      query: ({ applicationId, ...body }) => ({
        url: `/recruiter/applications/${applicationId}/reject`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Application', 'Shortlist', 'Interview'],
    }),

    /* Candidate search & shortlist */
    searchCandidates: build.query<Paginated<CandidateSearchResult>, CandidateSearchParams>({
      query: params => ({ url: '/recruiter/candidates', params }),
      providesTags: ['Candidate'],
    }),
    searchRecruiter: build.query<RecruiterSearchRecord[], RecruiterSearchParams>({
      query: ({ type, keyword }) => ({
        url: '/recruiter/search',
        params: { type, ...(keyword?.trim() ? { keyword: keyword.trim() } : {}) },
      }),
      transformResponse: normalizeRecruiterSearch,
    }),
    getCandidate: build.query<CandidateProfile & { user: User }, ID>({
      query: id => `/recruiter/candidates/${id}`,
      transformResponse: normalizeRecruiterCandidate,
      providesTags: (_r, _e, id) => [{ type: 'Candidate', id }],
    }),
    getShortlist: build.query<JobApplication[], { jobId?: ID }>({
      query: params => ({ url: '/recruiter/shortlist', params }),
      providesTags: ['Shortlist'],
    }),

    /* Interviews */
    getRecruiterInterviews: build.query<Interview[], void>({
      query: () => '/recruiter/interviews',
      providesTags: ['Interview'],
    }),
    scheduleInterview: build.mutation<
      Interview,
      { applicationId: ID; scheduledAt: string; mode: InterviewMode; locationOrLink?: string; notes?: string }
    >({
      query: body => ({ url: '/recruiter/interviews', method: 'POST', body }),
      invalidatesTags: ['Interview', 'Application'],
    }),

    /* Blocked job seekers */
    getBlockedJobSeekers: build.query<BlockedJobSeekerEntry[], void>({
      query: () => '/recruiter/blocked-job-seekers',
      transformResponse: (res: unknown) => {
        if (Array.isArray(res)) return res as BlockedJobSeekerEntry[];
        const r = res as { items?: unknown; data?: unknown };
        const list = r.items ?? r.data;
        return Array.isArray(list) ? (list as BlockedJobSeekerEntry[]) : [];
      },
      providesTags: ['BlockedCandidate'],
    }),
    blockJobSeeker: build.mutation<BlockedJobSeekerEntry, { jobSeekerId: number }>({
      query: ({ jobSeekerId }) => ({
        url: `/recruiter/job-seekers/${jobSeekerId}/block`,
        method: 'PUT',
      }),
      invalidatesTags: ['BlockedCandidate'],
    }),
    unblockJobSeeker: build.mutation<void, { jobSeekerId: number }>({
      query: ({ jobSeekerId }) => ({
        url: `/recruiter/job-seekers/${jobSeekerId}/block`,
        method: 'DELETE',
      }),
      invalidatesTags: ['BlockedCandidate'],
    }),

    /* Subscription & payments */
    getPlans: build.query<RecruiterPlan[], void>({
      query: () => '/recruiter/plans',
      transformResponse: normalizeRecruiterPlans,
      providesTags: ['Subscription'],
    }),
    getCurrentRecruiterPlan: build.query<RecruiterCurrentPlan | undefined, void>({
      query: () => '/recruiter/plans/current',
      transformResponse: normalizeRecruiterCurrentPlan,
      providesTags: ['Subscription'],
    }),
    activateRecruiterPlan: build.mutation<RecruiterCurrentPlan | Record<string, unknown>, { plan: string }>({
      query: body => ({ url: '/recruiter/plans/activate', method: 'POST', body }),
      invalidatesTags: ['Subscription', 'MyJobs'],
    }),
    createPaymentOrder: build.mutation<
      { orderId: string; amount: number; currency: string; gatewayKey: string },
      { planId: ID }
    >({
      query: body => ({ url: '/payments/orders', method: 'POST', body }),
    }),
    verifyPayment: build.mutation<{ success: boolean }, Record<string, string>>({
      query: body => ({ url: '/payments/verify', method: 'POST', body }),
      invalidatesTags: ['Subscription'],
    }),
  }),
});

export const {
  useUpdateCompanyMutation,
  useGetRecruiterProfileQuery,
  useGetRecruiterVerificationDocumentsQuery,
  useUploadRecruiterVerificationDocumentMutation,
  useUpsertRecruiterProfileMutation,
  useUploadRecruiterProfilePictureMutation,
  useGetMyJobsQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useUpdateJobStatusMutation,
  useGetJobsCountQuery,
  useGetActiveJobsCountQuery,
  useGetApplicationsCountQuery,
  useGetShortlistedCountQuery,
  useGetJobApplicationsQuery,
  useUpdateApplicationStatusMutation,
  useShortlistApplicationMutation,
  useScheduleApplicationInterviewMutation,
  useUpdateApplicationResultMutation,
  useRejectApplicationMutation,
  useSearchCandidatesQuery,
  useSearchRecruiterQuery,
  useGetCandidateQuery,
  useGetShortlistQuery,
  useGetRecruiterInterviewsQuery,
  useScheduleInterviewMutation,
  useGetPlansQuery,
  useGetCurrentRecruiterPlanQuery,
  useActivateRecruiterPlanMutation,
  useCreatePaymentOrderMutation,
  useVerifyPaymentMutation,
  useGetBlockedJobSeekersQuery,
  useBlockJobSeekerMutation,
  useUnblockJobSeekerMutation,
} = recruiterApi;

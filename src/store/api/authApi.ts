import { baseApi } from './baseApi';
import type { UserProfile } from '../slices/authSlice';

export interface LoginRequest {
  email: string;
  password?: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: UserProfile;
}

export interface UserProfileResponse {
  success: boolean;
  data: UserProfile;
}

/** what the super admin sends to make / edit a login */
export interface HospitalUserInput {
  name?: string;
  phone?: string;
  email?: string;
  password?: string;
  role?: string;
  permissions?: string[] | null;
  isActive?: boolean;
  branchName?: string;
}

export interface UsersListResponse {
  success: boolean;
  data: UserProfile[];
  pages: string[];
  canManageSuperAdmins: boolean;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['Auth'],
    }),
    getMe: builder.query<UserProfileResponse, void>({
      query: () => '/auth/me',
      providesTags: ['Auth'],
    }),
    getHospitalUsers: builder.query<UsersListResponse, void>({
      query: () => '/auth/users',
      providesTags: ['Users'],
    }),
    createHospitalUser: builder.mutation<{ success: boolean; message: string; data: UserProfile }, HospitalUserInput>({
      query: (body) => ({ url: '/auth/users', method: 'POST', body }),
      invalidatesTags: ['Users'],
    }),
    updateHospitalUser: builder.mutation<{ success: boolean; message: string; data: UserProfile }, { id: string; body: HospitalUserInput }>({
      query: ({ id, body }) => ({ url: `/auth/users/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Users'],
    }),
    deleteHospitalUser: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({ url: `/auth/users/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Users'],
    }),
    changePassword: builder.mutation<
      { success: boolean; message: string },
      { currentPassword: string; newPassword: string }
    >({
      query: (body) => ({
        url: '/auth/change-password',
        method: 'PUT',
        body,
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useLoginMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useChangePasswordMutation,
  useGetHospitalUsersQuery,
  useCreateHospitalUserMutation,
  useUpdateHospitalUserMutation,
  useDeleteHospitalUserMutation,
} = authApi;

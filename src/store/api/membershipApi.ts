import { baseApi } from './baseApi';

/** Membership rules (discount, points), members, points history and the discount limit of each medicine. */
export interface MembershipSettings {
  discountEnabled: boolean;
  discountPercent: number;
  minOrderAmount: number;
  pointsEnabled: boolean;
  earnPerAmount: number;
  earnPoints: number;
  redeemPoints: number;
  redeemAmount: number;
  protectCost: boolean;
  refillDays: number;
  updatedByName: string | null;
  updatedAt: string | null;
}
export type MembershipSettingsPayload = Partial<Omit<MembershipSettings, 'updatedByName' | 'updatedAt'>>;

export interface SettingsLogRow {
  id: string;
  changes: { field: string; from: number | boolean; to: number | boolean }[];
  byName: string | null;
  createdAt: string;
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  memberCode: string;
  isMember: boolean;
  isActive: boolean;
  memberSince: string | null;
  points: number;
  worth: number;
  lastLoginAt: string | null;
}

export interface MemberSummary {
  members: number;
  points: number;
  pointsWorth: number;
  earned: number;
  used: number;
  memberDiscount: number;
  pointsDiscount: number;
}

export interface PointsTransaction {
  id: string;
  type: 'earn' | 'redeem' | 'refund' | 'adjust';
  points: number;
  balanceAfter: number | null;
  refType: string | null;
  refNo: string | null;
  note: string | null;
  byName: string | null;
  createdAt: string;
}

export interface DiscountMedicine {
  id: string;
  name: string;
  generic: string | null;
  category: string | null;
  maxDiscountPercent: number | null;
}

type Page = { total: number; page: number; limit: number; totalPages: number };

export const membershipApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMembershipSettings: builder.query<{ success: boolean; data: MembershipSettings }, void>({
      query: () => '/membership/settings',
      providesTags: [{ type: 'Membership', id: 'SETTINGS' }],
    }),
    updateMembershipSettings: builder.mutation<{ success: boolean; message: string; data: MembershipSettings }, MembershipSettingsPayload>({
      query: (body) => ({ url: '/membership/settings', method: 'PUT', body }),
      invalidatesTags: [{ type: 'Membership', id: 'SETTINGS' }, { type: 'Membership', id: 'MEMBERS' }],
    }),
    getMembershipSettingsLog: builder.query<{ success: boolean; data: SettingsLogRow[] }, void>({
      query: () => '/membership/settings/log',
      providesTags: [{ type: 'Membership', id: 'SETTINGS' }],
    }),
    getMembers: builder.query<
      { success: boolean; data: Member[]; summary: MemberSummary; pagination: Page },
      { search?: string; filter?: 'members' | 'all'; sort?: 'points' | 'recent'; page?: number; limit?: number }
    >({
      query: (params) => ({ url: '/membership/members', params }),
      providesTags: [{ type: 'Membership', id: 'MEMBERS' }],
    }),
    getMemberTransactions: builder.query<
      { success: boolean; data: { transactions: PointsTransaction[] }; pagination: Page },
      { id: string; page?: number }
    >({
      query: ({ id, page }) => ({ url: `/membership/members/${id}/transactions`, params: { page } }),
      providesTags: [{ type: 'Membership', id: 'MEMBERS' }],
    }),
    adjustMemberPoints: builder.mutation<{ success: boolean; message: string }, { id: string; points: number; note: string }>({
      query: ({ id, ...body }) => ({ url: `/membership/members/${id}/adjust`, method: 'POST', body }),
      invalidatesTags: [{ type: 'Membership', id: 'MEMBERS' }],
    }),
    getDiscountMedicines: builder.query<
      { success: boolean; data: DiscountMedicine[]; categories: { category: string | null; count: number }[]; limited: number; pagination: Page },
      { search?: string; category?: string; filter?: 'limited'; page?: number; limit?: number }
    >({
      query: (params) => ({ url: '/membership/medicines', params }),
      providesTags: [{ type: 'Membership', id: 'MEDICINES' }],
    }),
    setMedicineDiscounts: builder.mutation<
      { success: boolean; message: string },
      { ids?: string[]; category?: string; maxDiscountPercent: number | null }
    >({
      query: (body) => ({ url: '/membership/medicines', method: 'PUT', body }),
      invalidatesTags: [{ type: 'Membership', id: 'MEDICINES' }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetMembershipSettingsQuery,
  useUpdateMembershipSettingsMutation,
  useGetMembershipSettingsLogQuery,
  useGetMembersQuery,
  useGetMemberTransactionsQuery,
  useAdjustMemberPointsMutation,
  useGetDiscountMedicinesQuery,
  useSetMedicineDiscountsMutation,
} = membershipApi;

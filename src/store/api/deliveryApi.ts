import { baseApi } from './baseApi';

/** Main branch home delivery: per-km charge + pharmacy location (hospital admin), and who confirmed app orders. */
export interface DeliverySettings {
  pharmacyId: number;
  name: string;
  address: string;
  deliveryEnabled: boolean;
  mode: 'flat' | 'per_km';
  flatCharge: number;
  baseCharge: number;
  baseKm: number;
  perKmRate: number;
  minCharge: number;
  maxKm: number | null;
  roadFactor: number;
  latitude: number | null;
  longitude: number | null;
  examples: { km: number; charge: number }[];
  mapsProvider: 'google' | 'openstreetmap';
}

export type DeliverySettingsPayload = Partial<
  Pick<DeliverySettings, 'mode' | 'flatCharge' | 'baseCharge' | 'baseKm' | 'perKmRate' | 'minCharge' | 'maxKm' | 'roadFactor' | 'latitude' | 'longitude'>
>;

export interface ConfirmHistoryRow {
  id: string;
  orderId: string;
  orderNo: string | null;
  action: string;
  actorType: string;
  actorId: string | null;
  actorName: string | null;
  note: string | null;
  minutesSinceOrder: number | null;
  createdAt: string;
  customerName: string | null;
  total: string | null;
  status: string | null;
}

export interface ConfirmHistoryResponse {
  success: boolean;
  data: ConfirmHistoryRow[];
  byStaff: { actorId: string | null; actorName: string | null; count: number; avgMinutes: number | null }[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export const deliveryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDeliverySettings: builder.query<{ success: boolean; data: DeliverySettings }, number | void>({
      query: (pharmacyId) => ({ url: '/online-orders/delivery-settings', params: pharmacyId ? { pharmacyId } : undefined }),
      providesTags: [{ type: 'Pharmacies', id: 'DELIVERY' }],
    }),
    updateDeliverySettings: builder.mutation<
      { success: boolean; message: string; data: DeliverySettings },
      { pharmacyId?: number; body: DeliverySettingsPayload }
    >({
      query: ({ pharmacyId, body }) => ({
        url: '/online-orders/delivery-settings',
        method: 'PUT',
        params: pharmacyId ? { pharmacyId } : undefined,
        body,
      }),
      invalidatesTags: [{ type: 'Pharmacies', id: 'DELIVERY' }],
    }),
    getConfirmHistory: builder.query<
      ConfirmHistoryResponse,
      { pharmacyId?: number; from?: string; to?: string; staffId?: string; page?: number }
    >({
      query: (params) => ({ url: '/online-orders/confirm-history', params }),
      providesTags: [{ type: 'Pharmacies', id: 'CONFIRM_HISTORY' }],
    }),
  }),
  overrideExisting: false,
});

export const { useGetDeliverySettingsQuery, useUpdateDeliverySettingsMutation, useGetConfirmHistoryQuery } = deliveryApi;

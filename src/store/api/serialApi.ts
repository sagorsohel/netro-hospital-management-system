import { baseApi } from './baseApi';

export interface DoctorSerial {
  id: string;
  tokenNo: string;
  serialNumber: number;
  doctorId: string;
  doctorName: string;
  doctorDepartment: string;
  doctorRoomNumber: string;
  doctorSerialContact?: string;
  patientId?: string;
  patientName: string;
  patientPhone: string;
  patientAge?: number | string;
  patientGender?: 'Male' | 'Female' | 'Other' | string;
  patientAddress?: string;
  appointmentDate: string; // YYYY-MM-DD
  estimatedTime: string; // e.g. "05:30 PM"
  visitType: 'First Visit' | 'Follow-up' | 'Report Show' | 'Emergency';
  consultationFee: number;
  discount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: 'Paid' | 'Unpaid' | 'Partial';
  paymentMethod: 'Cash' | 'bKash' | 'Nagad' | 'Card';
  symptoms?: string;
  status: 'Waiting' | 'In Consultation' | 'Completed' | 'Cancelled';
  createdAt: string;
  updatedAt?: string;
}

export interface SerialQueryParams {
  search?: string;
  doctorId?: string;
  date?: string;
  status?: string;
  patientPhone?: string;
  page?: number;
  limit?: number;
}

export interface CreateSerialPayload {
  doctorId: string;
  doctorName: string;
  doctorDepartment?: string;
  doctorRoomNumber?: string;
  doctorSerialContact?: string;
  patientId?: string;
  patientName: string;
  patientPhone: string;
  patientAge?: number | string;
  patientGender?: string;
  patientAddress?: string;
  appointmentDate: string;
  estimatedTime?: string;
  visitType: 'First Visit' | 'Follow-up' | 'Report Show' | 'Emergency';
  consultationFee: number;
  discount?: number;
  paidAmount?: number;
  dueAmount?: number;
  paymentStatus?: 'Paid' | 'Unpaid' | 'Partial';
  paymentMethod?: 'Cash' | 'bKash' | 'Nagad' | 'Card';
  symptoms?: string;
  status?: 'Waiting' | 'In Consultation' | 'Completed' | 'Cancelled';
}

/** Backend row (/api/v1/appointments) -> the serial shape the pages use */
type ApiAppointment = {
  id: string;
  tokenNo: string | null;
  serialNumber: number | null;
  patientId: string | null;
  patientName: string;
  patientPhone: string | null;
  patientAge: number | null;
  patientGender: string | null;
  patientAddress?: string | null;
  serialContact?: string | null;
  doctorId: string | null;
  doctorName: string;
  department: string | null;
  roomNumber: string | null;
  date: string;
  time: string;
  status: string | null;
  type: string | null;
  fee: string | number | null;
  discount: string | number | null;
  paidAmount: string | number | null;
  dueAmount: string | number | null;
  paymentStatus: string | null;
  paymentMethod: string | null;
  symptoms: string | null;
  createdAt: string | null;
  updatedAt?: string | null;
};

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const toSerial = (a: ApiAppointment): DoctorSerial => ({
  id: a.id,
  tokenNo: a.tokenNo || a.id,
  serialNumber: a.serialNumber || 0,
  doctorId: a.doctorId || '',
  doctorName: a.doctorName,
  doctorDepartment: a.department || '',
  doctorRoomNumber: a.roomNumber || '',
  doctorSerialContact: a.serialContact || undefined,
  patientId: a.patientId || undefined,
  patientName: a.patientName,
  patientPhone: a.patientPhone || '',
  patientAge: a.patientAge ?? undefined,
  patientGender: a.patientGender || undefined,
  patientAddress: a.patientAddress || '',
  appointmentDate: a.date,
  estimatedTime: a.time,
  visitType: (a.type || 'First Visit') as DoctorSerial['visitType'],
  consultationFee: num(a.fee),
  discount: num(a.discount),
  paidAmount: num(a.paidAmount),
  dueAmount: num(a.dueAmount),
  paymentStatus: (a.paymentStatus || 'Paid') as DoctorSerial['paymentStatus'],
  paymentMethod: (a.paymentMethod || 'Cash') as DoctorSerial['paymentMethod'],
  symptoms: a.symptoms || '',
  status: (a.status || 'Waiting') as DoctorSerial['status'],
  createdAt: a.createdAt || '',
  updatedAt: a.updatedAt || undefined,
});

type SerialListResponse = {
  success: boolean;
  data: DoctorSerial[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  queueMetrics?: {
    totalBooked: number;
    waitingCount: number;
    completedCount: number;
    currentServingSerial: number | null;
    nextSerialToCall: number | null;
  };
};

export const serialApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Serials are saved on the server (/appointments), so every computer sees the same list
    getDoctorSerials: builder.query<SerialListResponse, SerialQueryParams | void>({
      query: (params) => {
        const p: Record<string, string | number> = { limit: 500 };
        Object.entries(params || {}).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '' && v !== 'all') p[k] = v as string | number;
        });
        return { url: '/appointments', params: p };
      },
      transformResponse: (res: { success: boolean; data: ApiAppointment[]; pagination: SerialListResponse['pagination'] }) => {
        const data = (res.data || []).map(toSerial);
        const waiting = data.filter((s) => s.status === 'Waiting').sort((a, b) => a.serialNumber - b.serialNumber);
        const serving = data.find((s) => s.status === 'In Consultation');
        return {
          success: res.success,
          data,
          pagination: res.pagination,
          queueMetrics: {
            totalBooked: data.length,
            waitingCount: waiting.length,
            completedCount: data.filter((s) => s.status === 'Completed').length,
            currentServingSerial: serving ? serving.serialNumber : null,
            nextSerialToCall: waiting.length ? waiting[0].serialNumber : null,
          },
        };
      },
      providesTags: ['Appointments'],
    }),

    // Scanned barcode / typed token -> the serial (any date)
    getSerialByToken: builder.query<DoctorSerial, string>({
      query: (code) => `/appointments/token/${encodeURIComponent(code.trim())}`,
      transformResponse: (res: { data: ApiAppointment }) => toSerial(res.data),
    }),

    // New serial. A new customer is also saved in the Patients list on the server
    // (same phone + same name reuses the old profile).
    createDoctorSerial: builder.mutation<{ success: boolean; message: string; data: DoctorSerial }, CreateSerialPayload>({
      query: (p) => {
        const fee = p.consultationFee || 0;
        const discount = p.discount || 0;
        const total = Math.max(0, fee - discount);
        const paid = p.paidAmount !== undefined ? p.paidAmount : total;
        const due = p.dueAmount !== undefined ? p.dueAmount : Math.max(0, total - paid);
        return {
          url: '/appointments',
          method: 'POST',
          body: {
            patientId: p.patientId || undefined,
            patientName: p.patientName,
            patientPhone: p.patientPhone,
            patientAge: p.patientAge === '' ? undefined : p.patientAge,
            patientGender: p.patientGender,
            patientAddress: p.patientAddress || undefined,
            doctorId: p.doctorId,
            doctorName: p.doctorName,
            department: p.doctorDepartment || undefined,
            roomNumber: p.doctorRoomNumber || undefined,
            serialContact: p.doctorSerialContact || undefined,
            date: p.appointmentDate,
            time: p.estimatedTime || undefined,
            type: p.visitType,
            fee,
            discount,
            paidAmount: paid,
            dueAmount: due,
            paymentStatus: p.paymentStatus || (due === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid'),
            paymentMethod: p.paymentMethod || 'Cash',
            symptoms: p.symptoms || undefined,
            status: p.status || 'Waiting',
          },
        };
      },
      transformResponse: (res: { success: boolean; message: string; data: ApiAppointment }) => ({
        success: res.success,
        message: res.message,
        data: toSerial(res.data),
      }),
      invalidatesTags: ['Appointments', 'Patients'],
    }),

    updateDoctorSerialStatus: builder.mutation<
      { success: boolean; message: string; data: DoctorSerial },
      { id: string; status: 'Waiting' | 'In Consultation' | 'Completed' | 'Cancelled' }
    >({
      query: ({ id, status }) => ({ url: `/appointments/${id}/status`, method: 'PATCH', body: { status } }),
      transformResponse: (res: { success: boolean; message: string; data: ApiAppointment }) => ({
        success: res.success,
        message: res.message,
        data: toSerial(res.data),
      }),
      invalidatesTags: ['Appointments', 'Patients'],
    }),

    deleteDoctorSerial: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({ url: `/appointments/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Appointments', 'Patients'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetDoctorSerialsQuery,
  useLazyGetSerialByTokenQuery,
  useCreateDoctorSerialMutation,
  useUpdateDoctorSerialStatusMutation,
  useDeleteDoctorSerialMutation,
} = serialApi;

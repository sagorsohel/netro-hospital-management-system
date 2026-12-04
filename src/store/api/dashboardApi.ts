import { baseApi } from './baseApi';

export interface HospitalDashboard {
  generatedAt: string;
  today: { income: number; expense: number; newPatients: number; diagnosticInvoices: number; admissions: number };
  thisMonth: { income: number; expense: number; net: number; newPatients: number };
  totals: {
    income: number;
    expense: number;
    net: number;
    due: number;
    patients: number;
    doctors: number;
    activeDoctors: number;
    departments: number;
    staff: number;
    activeStaff: number;
    monthlySalary: number;
    expenseEntries: number;
  };
  diagnostic: { invoices: number; tests: number; billed: number; collected: number; due: number };
  admissions: { total: number; admitted: number; discharged: number; operations: number; billed: number; collected: number; due: number };
  beds: { rooms: number; total: number; occupied: number };
  equipment: { items: number; value: number; working: number; repair: number; broken: number };
  shareholders: { count: number; invested: number; shareValue: number; sharePaid: number; shareDue: number; payouts: number };
  pharmacy: { pharmacies: number; sales: number };
  daily: { date: string; diagnostic: number; admission: number; income: number; expense: number; newPatients: number }[];
  monthly: { month: string; diagnostic: number; admission: number; income: number; expense: number; net: number }[];
  expenseByCategory: { category: string; total: number; count: number }[];
  admissionsByStatus: { status: string; count: number }[];
  diagnosticBySample: { status: string; count: number }[];
  patientsByGender: { gender: string; count: number }[];
  patientsByAge: { band: string; count: number }[];
  doctorsByDepartment: { department: string; count: number }[];
  paymentMethods: { method: string; total: number }[];
  topTests: { name: string; count: number; revenue: number }[];
  recentAdmissions: { id: string; admissionNo: string; patientName: string; room: string; doctorName: string | null; status: string; grandTotal: number; due: number; date: string }[];
  recentDiagnostic: {
    id: string;
    invoiceNo: string;
    patientName: string;
    doctorName: string | null;
    tests: number;
    grandTotal: number;
    due: number;
    paymentStatus: string;
    sampleStatus: string;
    date: string;
  }[];
}

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /dashboard — every total, trend and recent item for the home page
    getHospitalDashboard: builder.query<{ success: boolean; data: HospitalDashboard }, void>({
      query: () => '/dashboard',
      providesTags: ['Stats', 'Admissions', 'DiagnosticInvoices', 'Expenses', 'Patients'],
    }),
  }),
  overrideExisting: false,
});

export const { useGetHospitalDashboardQuery } = dashboardApi;

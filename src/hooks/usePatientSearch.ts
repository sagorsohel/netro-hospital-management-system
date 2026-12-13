import { useEffect, useMemo, useRef, useState } from 'react';
import { useGetPatientByIdQuery, useGetPatientsQuery, type PatientProfile } from '../store/api/patientApi';

/**
 * Customer search for the Serial / Admission / Test POS pages.
 * Searches the WHOLE patient list on the server (name, phone or patient ID),
 * not only the first 100, so every saved customer can be found.
 * Keeps every customer it has shown, so a picked customer stays available.
 */
export const usePatientSearch = (searchTerm: string, prefillPatientId?: string | null) => {
  // after picking, the box shows "phone — name": search by the phone part
  const raw = (searchTerm || '').split(' — ')[0].trim();
  const [query, setQuery] = useState(raw);
  useEffect(() => {
    const t = setTimeout(() => setQuery(raw), 250);
    return () => clearTimeout(t);
  }, [raw]);

  const { data, isLoading, isFetching } = useGetPatientsQuery({ search: query || undefined, limit: 20 });
  const { data: prefill } = useGetPatientByIdQuery(prefillPatientId || '', { skip: !prefillPatientId });

  const seen = useRef(new Map<string, PatientProfile>());
  const list = useMemo(() => {
    const results = data?.data || [];
    const extra = prefill?.data ? [prefill.data] : [];
    [...results, ...extra].forEach((p) => seen.current.set(p.id, p));
    const ids = new Set(results.map((p) => p.id));
    // search results first, then customers already shown/picked (so they can still be selected)
    return [...results, ...[...seen.current.values()].filter((p) => !ids.has(p.id))];
  }, [data, prefill]);

  return { data: { data: list }, isLoading, isFetching };
};

import React from "react";
import { Outlet } from "react-router-dom";
import { HospitalSidebar } from "./HospitalSidebar";
import { HospitalHeader } from "./HospitalHeader";
import { GlobalBarcodeScanner } from "../serials/GlobalBarcodeScanner";
import { useGetMeQuery } from "../../store/api/authApi";
import { useAppDispatch } from "../../store/hooks";
import { logout, userRefreshed } from "../../store/slices/authSlice";

export const HospitalLayout: React.FC = () => {
  const dispatch = useAppDispatch();
  // pages can change while someone is logged in: refresh them now and then
  const { data: me, error: meError } = useGetMeQuery(undefined, { pollingInterval: 120000, refetchOnFocus: true, refetchOnMountOrArgChange: true });
  React.useEffect(() => {
    if (me?.data) dispatch(userRefreshed(me.data));
  }, [me, dispatch]);
  React.useEffect(() => {
    // account deleted or switched off: back to the login page
    const status = (meError as { status?: number } | undefined)?.status;
    if (status === 401 || status === 403) dispatch(logout());
  }, [meError, dispatch]);

  return (
    <div className="h-screen overflow-hidden bg-[#F8FAFC] text-dark flex flex-col gap-4 font-sans select-none">
      {/* 1. Ultra Clean Top Floating Navigation Bar - Fixed */}
      <HospitalHeader />

      {/* 2. Main Content Canvas: Fixed Sidebar + Scrollable Content */}
      <div className="flex-1 flex gap-4 lg:gap-5 items-stretch min-h-0 overflow-hidden">
        {/* Left Fixed Floating Rounded Sidebar */}
        <div className="hidden md:flex h-full shrink-0">
          <HospitalSidebar />
        </div>

        {/* Right Scrollable Dashboard Canvas - Content Scrolls smoothly via Outlet */}
        <main
          className="flex-1 h-full overflow-y-auto no-scrollbar pr-1"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <Outlet />
        </main>
      </div>

      {/* Barcode scanner: scan any serial token slip on any page to open it */}
      <GlobalBarcodeScanner />
    </div>
  );
};

export default HospitalLayout;

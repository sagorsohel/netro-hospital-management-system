import React from 'react';
import { Crown, ArrowRight, X, AlertTriangle } from 'lucide-react';

export interface BranchRef {
  id: number;
  name: string;
}

interface MainBranchConfirmModalProps {
  isOpen: boolean;
  /** 'make' = this pharmacy becomes the main branch, 'remove' = it stops being main */
  mode: 'make' | 'remove';
  /** the pharmacy being changed (for a new pharmacy: id 0 and its typed name) */
  target: BranchRef | null;
  /** the pharmacy that is the main branch right now */
  currentMain: BranchRef | null;
  isLoading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Asks before the main branch changes. Only one pharmacy can be the main branch,
 * so making a new one main takes the mark away from the current one.
 */
export const MainBranchConfirmModal: React.FC<MainBranchConfirmModalProps> = ({
  isOpen,
  mode,
  target,
  currentMain,
  isLoading,
  onConfirm,
  onClose,
}) => {
  if (!isOpen || !target) return null;
  const isNew = !target.id;
  const label = isNew ? target.name || 'the new pharmacy' : `${target.name} (#${target.id})`;
  const willReplace = mode === 'make' && currentMain && currentMain.id !== target.id;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs select-none">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          type="button"
          className="absolute right-4 top-4 h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-dark hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6 pt-7 text-center">
          <div
            className={`mx-auto h-14 w-14 rounded-2xl flex items-center justify-center ring-4 ${
              mode === 'make' ? 'bg-amber-50 text-amber-500 ring-amber-100/70' : 'bg-slate-100 text-slate-500 ring-slate-100'
            }`}
          >
            <Crown className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-black text-dark">
            {mode === 'make' ? 'Make this the main branch?' : 'Remove main branch?'}
          </h3>
          <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
            {mode === 'make' ? (
              <>
                <span className="font-bold text-dark">{label}</span> will become the hospital's main pharmacy branch.
                Only one branch can be the main branch.
              </>
            ) : (
              <>
                <span className="font-bold text-dark">{label}</span> will no longer be the main branch. No pharmacy will be
                the main branch until you choose one again.
              </>
            )}
          </p>

          {willReplace && (
            <div className="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-left">
              <div className="flex items-start gap-2 text-[11px] text-amber-800">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Right now <span className="font-bold">{currentMain!.name} (#{currentMain!.id})</span> is the main branch.
                  It will stop being the main branch automatically.
                </span>
              </div>
              <div className="mt-3 flex items-center justify-center gap-2 text-[11px] font-bold">
                <span className="px-2.5 py-1 rounded-xl bg-white border border-amber-200 text-slate-500 line-through decoration-amber-500/60 truncate max-w-[42%]">
                  {currentMain!.name}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span className="px-2.5 py-1 rounded-xl bg-amber-500 text-white flex items-center gap-1 truncate max-w-[48%]">
                  <Crown className="h-3 w-3 shrink-0" />
                  <span className="truncate">{isNew ? target.name || 'New pharmacy' : target.name}</span>
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 pb-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 h-10 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
              mode === 'make' ? 'bg-amber-500 hover:bg-amber-600 shadow-sm shadow-amber-500/30' : 'bg-slate-700 hover:bg-slate-800'
            }`}
          >
            {isLoading ? (
              <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Crown className="h-4 w-4" />
            )}
            <span>{mode === 'make' ? (isNew ? 'Yes, create as main branch' : 'Yes, make main branch') : 'Yes, remove'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

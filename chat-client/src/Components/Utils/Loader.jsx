export default function Loader({ isPending, text = 'Loading...' }) {
  if (!isPending) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14111F]/70 p-4 backdrop-blur-sm"
    >
      <div className="flex w-full max-w-[16rem] flex-col items-center gap-3 rounded-2xl border border-[#2C2640] bg-[#1A1628] px-6 py-5 shadow-xl sm:max-w-xs sm:gap-4 sm:px-8 sm:py-6">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#2C2640] border-t-[#FF6B4D] sm:h-10 sm:w-10" />
        <p className="text-sm font-medium text-[#F3F1F7] sm:text-base">{text}</p>
      </div>
    </div>
  );
}

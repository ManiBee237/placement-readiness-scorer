export default function Topbar({ tabs, activeTab, onChangeTab, online, modelReady, latencyMs }) {
  return (
    <header className="sticky top-0 z-40">
      <div className="h-1 w-full" style={{ background: "linear-gradient(90deg,#FEB21A,#134686)" }} />

      <div className="backdrop-blur bg-white/70 border-b" style={{borderColor:"#e5e7eb"}}>
        <div className="mx-auto max-w-7xl px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-[#134686] grid place-items-center text-white shadow-sm">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="3" width="18" height="18" rx="3" stroke="white" />
                  <path d="M7 8h10M7 12h10M7 16h6" stroke="white" strokeWidth="1.6" strokeLinecap="round"/>
                </svg>
              </div>
              <div>
                <div className="text-[15px] leading-none font-medium text-[#0f172a]">Placement Readiness</div>
                <div className="text-[11px] leading-none text-gray-500">React • Express • FastAPI</div>
              </div>
            </div>

            {/* Tabs */}
            <nav className="hidden md:flex items-center gap-1">
              {tabs.map(t => (
                <button
                  key={t.id}
                  onClick={() => onChangeTab(t.id)}
                  className={`relative px-3 py-2 rounded-xl text-sm transition border
                    ${activeTab===t.id
                      ? "bg-[#134686] text-white border-[#134686]"
                      : "bg-white text-[#0f172a] hover:bg-gray-50 border-gray-200"}`}
                >
                  {t.label}
                  {activeTab===t.id && (
                    <span className="absolute -bottom-[6px] left-3 right-3 h-[2px] rounded-full"
                          style={{background:"#FEB21A"}} />
                  )}
                </button>
              ))}
            </nav>

            {/* Status */}
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs border"
                    style={{background: online ? "rgba(16,185,129,.10)" : "rgba(239,68,68,.10)",
                            color: online ? "#065f46" : "#7f1d1d",
                            borderColor: online ? "rgba(16,185,129,.35)" : "rgba(239,68,68,.35)"}}>
                <span className={`h-2 w-2 rounded-full ${online ? "bg-green-500" : "bg-red-500"}`} />
                {online ? "Gateway Online" : "Gateway Offline"}
              </span>

              <span className="hidden sm:inline text-xs text-gray-600">
                {online ? (modelReady ? "Model: Trained" : "Model: Not yet") : "—"}
              </span>

              <span className="hidden md:inline text-xs text-gray-400">
                {latencyMs!=null ? `${latencyMs} ms` : ""}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

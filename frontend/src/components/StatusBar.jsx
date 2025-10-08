export default function StatusBar({ online, modelReady, latencyMs, onRefresh }) {
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30">
      <div className="rounded-2xl border bg-white/90 backdrop-blur px-4 py-2 shadow-sm flex items-center gap-3">
        <span className={`h-2 w-2 rounded-full ${online ? "bg-green-500" : "bg-red-500"}`} />
        <span className="text-sm">{online ? "Backend online" : "Backend offline"}</span>
        <span className="text-xs text-gray-500">• Model: {modelReady ? "trained" : "not yet"}</span>
        {latencyMs!=null && <span className="text-xs text-gray-400">• {latencyMs} ms</span>}
        <button onClick={onRefresh}
                className="ml-2 rounded-lg border px-2 py-1 text-xs hover:bg-gray-50">
          Refresh
        </button>
      </div>
    </div>
  );
}

import { useState } from "react";
import Dashboard from "./pages/Dashboard.jsx";
import Train from "./pages/Train.jsx";
import Predict from "./pages/Predict.jsx";
import Settings from "./pages/Settings.jsx";
import Topbar from "./components/Topbar.jsx";
import StatusBar from "./components/StatusBar.jsx";
import { useBackendStatus } from "./hooks/useBackendStatus.js";

const tabs = [
  { id: "dashboard", label: "Dashboard" },
  { id: "train", label: "Train" },
  { id: "predict", label: "Predict" },
  { id: "settings", label: "Settings" },
];

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const { online, modelReady, latencyMs, refresh } = useBackendStatus(4000);

  return (
    <div className="min-h-dvh bg-gray-50 text-slate-900">
      <Topbar
        tabs={tabs}
        activeTab={tab}
        onChangeTab={setTab}
        online={online}
        modelReady={modelReady}
        latencyMs={latencyMs}
      />

      <main className="mx-auto max-w-7xl p-6">
        {tab === "dashboard" && <Dashboard />}
        {tab === "train" && <Train />}
        {tab === "predict" && <Predict />}
        {tab === "settings" && <Settings />}
      </main>

      {/* <StatusBar
        online={online}
        modelReady={modelReady}
        latencyMs={latencyMs}
        onRefresh={refresh}
      /> */}
    </div>
  );
}

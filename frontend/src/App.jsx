import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './views/DashboardView';
import { DatasetsView } from './views/DatasetsView';
import { FineTuneView } from './views/FineTuneView';
import { JobsView } from './views/JobsView';
import { ModelsView } from './views/ModelsView';
import { AuthView } from './views/AuthView';
import { datasetsApi, jobsApi, modelsApi, userApi, errorMessage } from './services/api';

const REFRESH_INTERVAL_MS = 5000;

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('selftune_token'));
  const [activeTab, setActiveTab] = useState('dashboard');
  const [datasets, setDatasets] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [models, setModels] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(token));

  // Sync token changes to localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem('selftune_token', token);
    } else {
      localStorage.removeItem('selftune_token');
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;

    const loadList = (request, setList) =>
      request()
        .then(setList)
        .catch(error => setLoadError(errorMessage(error, 'Could not load data.')));

    Promise.all([
      userApi.getProfile().catch(() => null),
      loadList(datasetsApi.getDatasets, setDatasets),
      loadList(jobsApi.getJobs, setJobs),
      loadList(modelsApi.getModels, setModels),
    ]).then(([profile]) => {
      if (!profile) {
        setToken(null);
      }
      setUser(profile);
      setLoading(false);
    });
  }, [token]);

  const hasPendingWork =
    datasets.some(dataset => dataset.status === 'processing') ||
    jobs.some(job => job.status === 'queued' || job.status === 'running');

  useEffect(() => {
    if (!token || !hasPendingWork) return;

    const refresh = () => {
      datasetsApi.getDatasets().then(setDatasets).catch(console.error);
      jobsApi.getJobs().then(setJobs).catch(console.error);
      modelsApi.getModels().then(setModels).catch(console.error);
    };
    const timer = setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [token, hasPendingWork]);

  if (loading) {
    return (
      <div className="flex h-screen bg-[#0B0F19] items-center justify-center text-slate-400">
        <div className="animate-pulse">Loading platform...</div>
      </div>
    );
  }

  // Auth Guard
  if (!token) {
    return <AuthView setToken={setToken} />;
  }

  const navigate = (tab) => setActiveTab(tab);

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setDatasets([]);
    setJobs([]);
    setModels([]);
    setActiveTab('dashboard');
  };

  return (
    <div className="flex h-screen bg-[#0B0F19] text-slate-300 font-sans selection:bg-indigo-500/30">
      <Sidebar activeTab={activeTab} navigate={navigate} user={user} onLogout={handleLogout} />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header activeTab={activeTab} onLogout={handleLogout} />

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-6xl mx-auto">
            {loadError && <p className="mb-4 text-sm text-rose-400">{loadError}</p>}
            {activeTab === 'dashboard' && <DashboardView jobs={jobs} models={models} navigate={navigate} />}
            {activeTab === 'datasets' && <DatasetsView datasets={datasets} setDatasets={setDatasets} />}
            {activeTab === 'finetune' && <FineTuneView datasets={datasets} setJobs={setJobs} navigate={navigate} />}
            {activeTab === 'jobs' && <JobsView jobs={jobs} datasets={datasets} />}
            {activeTab === 'models' && <ModelsView models={models} />}
          </div>
        </div>
      </main>
    </div>
  );
}

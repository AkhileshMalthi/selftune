import React from 'react';
import { AlertCircle } from 'lucide-react';
import { StatusBadge, MetricCard } from '../SharedUI';
import { JobDetailsEmptyState } from './JobDetailsEmptyState';

export function JobDetails({ selectedJob, datasetName }) {
    if (!selectedJob) {
        return <JobDetailsEmptyState />;
    }

    return (
        <div className="xl:col-span-2 border border-slate-800 bg-[#151B2B] rounded-xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-800">
                <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-xl font-bold text-white">Job #{selectedJob.id}</h2>
                    <StatusBadge status={selectedJob.status} />
                </div>
                <p className="text-sm text-slate-400">Base: {selectedJob.base_model} • Dataset: {datasetName || selectedJob.dataset_id}</p>
            </div>

            <div className="p-6 flex-1 overflow-y-auto space-y-4">
                {selectedJob.error_message && (
                    <div className="p-4 rounded-lg bg-rose-900/10 border border-rose-900/30 text-rose-400 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <p className="text-sm">{selectedJob.error_message}</p>
                    </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                    <MetricCard label="Epochs" value={selectedJob.num_epochs} />
                    <MetricCard label="Learning Rate" value={selectedJob.learning_rate} />
                </div>
            </div>
        </div>
    );
}

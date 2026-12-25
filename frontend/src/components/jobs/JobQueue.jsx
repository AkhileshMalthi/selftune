import React from 'react';
import { StatusBadge } from '../SharedUI';
import { JobQueueEmptyState } from './JobQueueEmptyState';

export function JobQueue({ jobs, selectedJob, selectJob }) {
    return (
        <div className="xl:col-span-1 border border-slate-800 bg-[#151B2B] rounded-xl overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-800 bg-[#0B0F19]">
                <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Experiment Queue</h2>
            </div>
            <div className="overflow-y-auto flex-1 p-2 space-y-1">
                {jobs.length === 0 ? (
                    <JobQueueEmptyState />
                ) : (
                    jobs.map(job => (
                        <div
                            key={job.id}
                            onClick={() => selectJob(job.id)}
                            className={`p-4 rounded-lg cursor-pointer transition-all border ${selectedJob?.id === job.id ? 'bg-[#1E2638] border-indigo-500/50' : 'bg-transparent border-transparent hover:bg-slate-800/50'}`}
                        >
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="text-sm font-medium text-white truncate pr-2">Job #{job.id}</h3>
                                <StatusBadge status={job.status} small />
                            </div>
                            <p className="text-xs text-slate-400 truncate">{job.base_model}</p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

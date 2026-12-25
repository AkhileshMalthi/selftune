import React, { useState } from 'react';
import { JobQueue } from '../components/jobs/JobQueue';
import { JobDetails } from '../components/jobs/JobDetails';

export function JobsView({ jobs, datasets }) {
    const [selectedJobId, setSelectedJobId] = useState(null);
    const selectedJob = jobs.find(job => job.id === selectedJobId) || jobs[0];
    const dataset = datasets.find(candidate => candidate.id === selectedJob?.dataset_id);

    return (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 h-[calc(100vh-8rem)]">
            <JobQueue jobs={jobs} selectedJob={selectedJob} selectJob={setSelectedJobId} />
            <JobDetails selectedJob={selectedJob} datasetName={dataset?.name} />
        </div>
    );
}

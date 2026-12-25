import React from 'react';
import { FileJson } from 'lucide-react';
import { Badge } from '../SharedUI';
import { DatasetEmptyState } from './DatasetEmptyState';

function ValidationSummary({ report }) {
    if (!report) {
        return null;
    }
    return (
        <div className="text-xs text-slate-500">
            <p>{report.invalid_format_count} bad rows, {report.duplicate_count} duplicates</p>
            {report.error_message && <p className="text-rose-400">{report.error_message}</p>}
        </div>
    );
}

export function DatasetTable({ datasets }) {
    if (datasets.length === 0) {
        return <DatasetEmptyState />;
    }

    return (
        <div className="bg-[#151B2B] border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-[#0B0F19] border-b border-slate-800 text-slate-400 text-xs uppercase tracking-wider">
                        <th className="p-4 font-medium">Dataset Name</th>
                        <th className="p-4 font-medium">Rows</th>
                        <th className="p-4 font-medium">Validation Status</th>
                        <th className="p-4 font-medium text-right">Uploaded</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                    {datasets.map(ds => (
                        <tr key={ds.id} className="hover:bg-slate-800/20 transition-colors">
                            <td className="p-4">
                                <div className="flex items-center gap-3">
                                    <FileJson className="w-5 h-5 text-indigo-400" />
                                    <div>
                                        <p className="text-sm font-medium text-white">{ds.name}</p>
                                        <p className="text-xs text-slate-500">{ds.id}</p>
                                    </div>
                                </div>
                            </td>
                            <td className="p-4 text-sm text-slate-300">
                                {ds.validation_report?.total_rows ? `${(ds.validation_report.total_rows).toLocaleString()} rows` : 'Pending'}
                            </td>
                            <td className="p-4">
                                <div className="flex flex-col gap-2">
                                    <Badge variant={ds.status === 'ready' ? 'green' : (ds.status === 'processing' ? 'blue' : 'red')}>
                                        {ds.status === 'ready' ? 'Passed Checks' : (ds.status === 'processing' ? 'Validating...' : 'Failed Checks')}
                                    </Badge>
                                    <ValidationSummary report={ds.validation_report} />
                                </div>
                            </td>
                            <td className="p-4 text-sm text-right text-slate-400">{new Date(ds.created_at).toLocaleDateString()}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

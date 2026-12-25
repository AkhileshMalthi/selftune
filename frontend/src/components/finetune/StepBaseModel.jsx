import React from 'react';
import { Box } from 'lucide-react';
import { BASE_MODELS } from './baseModels';

export function StepBaseModel({ formData, setFormData }) {
    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h3 className="text-lg font-medium text-white mb-4">1. Select Base Model</h3>
            <div className="grid grid-cols-2 gap-4">
                {BASE_MODELS.map(model => (
                    <div
                        key={model}
                        onClick={() => setFormData({ ...formData, baseModel: model })}
                        className={`p-4 rounded-xl border cursor-pointer transition-all ${formData.baseModel === model ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-700 bg-[#0B0F19] hover:border-slate-500'}`}
                    >
                        <Box className={`w-6 h-6 mb-3 ${formData.baseModel === model ? 'text-indigo-400' : 'text-slate-400'}`} />
                        <p className="font-medium text-white">{model.split('/')[1]}</p>
                        <p className="text-xs text-slate-500 mt-1">Small enough to train on a CPU.</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

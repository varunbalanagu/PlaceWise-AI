import React from 'react';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Briefcase, Mail, Phone, Building } from 'lucide-react';

export const OfficerProfilePage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Placement Officer Profile</h2>
        <p className="text-xs text-slate-500 mt-1">Training and placement administration credentials</p>
      </div>

      <Card>
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <img
            src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80"
            alt="Prof Sarah Jenkins"
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
          />
          <div>
            <h3 className="text-lg font-bold text-slate-900">Prof. Sarah Jenkins</h3>
            <p className="text-xs text-slate-500">Director of Corporate Relations & Placements</p>
            <Badge variant="brand" className="mt-2">Active Official</Badge>
          </div>
        </div>

        <div className="pt-6 space-y-3 text-xs text-slate-700">
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-slate-400" />
            <span>officer@placewise.ai</span>
          </div>
          <div className="flex items-center gap-3">
            <Building className="w-4 h-4 text-slate-400" />
            <span>Center for Career Advancement, Main Admin Block Room 204</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="w-4 h-4 text-slate-400" />
            <span>+1 (555) 321-9870</span>
          </div>
        </div>
      </Card>
    </div>
  );
};

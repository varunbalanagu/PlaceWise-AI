import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { driveService } from '../../services/driveService';
import { PlacementDrive } from '../../types';
import { Search, MapPin, Calendar, DollarSign, ArrowRight, ShieldCheck } from 'lucide-react';

export const PlacementDrivesPage: React.FC = () => {
  const [drives, setDrives] = useState<PlacementDrive[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [minCtc, setMinCtc] = useState('0');

  useEffect(() => {
    const fetchDrives = async () => {
      setLoading(true);
      try {
        const data = await driveService.getDrives();
        setDrives(data);
      } finally {
        setLoading(false);
      }
    };
    fetchDrives();
  }, []);

  const filtered = drives.filter((d) => {
    const matchesSearch =
      d.companyName.toLowerCase().includes(search.toLowerCase()) ||
      d.roleTitle.toLowerCase().includes(search.toLowerCase());
    const matchesCtc = d.ctcLpa >= parseFloat(minCtc);
    return matchesSearch && matchesCtc;
  });

  if (loading) return <LoadingSkeleton type="card" count={3} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Campus Placement Drives</h2>
          <p className="text-xs text-slate-500 mt-1">Browse active hiring drives, check eligibility, and perform skill-gap analysis</p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search company name or role title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            value={minCtc}
            onChange={(e) => setMinCtc(e.target.value)}
            options={[
              { value: '0', label: 'All CTC Ranges' },
              { value: '15', label: 'Min 15+ LPA' },
              { value: '20', label: 'Min 20+ LPA' },
              { value: '25', label: 'Min 25+ LPA' },
            ]}
          />
        </div>
      </div>

      {/* Drives Grid */}
      {filtered.length === 0 ? (
        <EmptyState title="No placement drives found" description="Try clearing your search filters to view all available campus drives." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((drive) => (
            <Card key={drive.id} className="flex flex-col justify-between hover:border-brand-400 transition-all shadow-xs">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={drive.companyLogo}
                      alt={drive.companyName}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{drive.roleTitle}</h3>
                      <p className="text-xs font-medium text-slate-500">{drive.companyName}</p>
                    </div>
                  </div>
                  <Badge variant={drive.isApplied ? 'success' : 'brand'}>
                    {drive.isApplied ? 'Applied' : 'Active'}
                  </Badge>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">{drive.description}</p>

                <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>CTC: <strong className="text-slate-900">{drive.ctcLpa} LPA</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{drive.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Drive Date: <strong>{drive.driveDate}</strong></span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <Link to={`/student/drives/${drive.id}/skill-gap`} className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Skill-Gap Analysis
                </Link>
                <Link to={`/student/drives/${drive.id}`}>
                  <Button size="sm" variant="primary" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                    Details
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

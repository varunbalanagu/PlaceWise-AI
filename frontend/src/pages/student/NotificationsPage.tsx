import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { notificationService } from '../../services/notificationService';
import { AppNotification } from '../../types';
import { Bell, Check, Briefcase, FileText, CheckCircle2 } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const fetchNotifs = async () => {
    setLoading(true);
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkAllRead = async () => {
    const updated = await notificationService.markAllAsRead();
    setNotifications(updated);
    addToast('info', 'All Marked as Read', 'All notifications updated.');
  };

  if (loading) return <LoadingSkeleton type="table" count={4} />;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Notifications & Alerts</h2>
          <p className="text-xs text-slate-500 mt-1">Campus drive updates, assessment reports, and preparation reminders</p>
        </div>
        <Button variant="outline" size="sm" leftIcon={<Check className="w-4 h-4" />} onClick={handleMarkAllRead}>
          Mark All as Read
        </Button>
      </div>

      <Card>
        <div className="divide-y divide-slate-100">
          {notifications.map((n) => (
            <div key={n.id} className={`p-4 flex items-start gap-4 transition-colors ${n.read ? 'bg-white' : 'bg-brand-50/30'}`}>
              <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
                  <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
              </div>
              {!n.read && <span className="w-2.5 h-2.5 bg-brand-600 rounded-full shrink-0 mt-1.5" />}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

interface Props {
  targetDate: string;
  label?: string;
  compact?: boolean;
  onExpire?: () => void;
}

export const CountdownTimer: React.FC<Props> = ({
  targetDate,
  label = 'Deadline',
  compact = false,
}) => {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isUrgent, setIsUrgent] = useState<boolean>(false);
  const [isPast, setIsPast] = useState<boolean>(false);

  useEffect(() => {
    function calculate() {
      const target = new Date(targetDate).getTime();
      const now = Date.now();
      const diff = target - now;

      if (diff <= 0) {
        setIsPast(true);
        const overMinutes = Math.floor(Math.abs(diff) / 60000);
        setTimeLeft(`${overMinutes}m overdue`);
        return;
      }

      setIsPast(false);
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);

      setIsUrgent(minutes < 10);
      setTimeLeft(`${minutes}m ${seconds}s`);
    }

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
          isPast
            ? 'bg-rose-50 text-rose-700 border border-rose-200'
            : isUrgent
            ? 'bg-amber-50 text-amber-800 border border-amber-200'
            : 'bg-slate-100 text-slate-700 border border-slate-200'
        }`}
      >
        <Clock className="w-2.5 h-2.5" />
        <span>{timeLeft}</span>
      </span>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-mono font-medium transition-all ${
        isPast
          ? 'bg-rose-50 text-rose-700 border border-rose-200'
          : isUrgent
          ? 'bg-amber-50 text-amber-800 border border-amber-200 animate-pulse'
          : 'bg-slate-50 text-slate-700 border border-slate-200'
      }`}
    >
      <Clock className={`w-3.5 h-3.5 ${isPast ? 'text-rose-600' : isUrgent ? 'text-amber-600' : 'text-slate-400'}`} />
      <span>{label}:</span>
      <span className="font-bold">{timeLeft}</span>
    </div>
  );
};

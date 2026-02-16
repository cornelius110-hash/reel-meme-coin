"use client";

import { useState, useEffect } from "react";

interface CountdownTimerProps {
  targetDate: Date;
}

export function CountdownTimer({ targetDate }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = targetDate.getTime() - new Date().getTime();
      if (difference > 0) {
        return {
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        };
      }
      return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  const timeBlocks = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Minutes", value: timeLeft.minutes },
    { label: "Seconds", value: timeLeft.seconds },
  ];

  return (
    <div className="flex items-center justify-center gap-3">
      {timeBlocks.map((block, index) => (
        <div key={block.label} className="flex items-center gap-3">
          <div className="w-16 sm:w-20 bg-slate-800/50 rounded-xl p-3 text-center border border-slate-700/50">
            <div className="text-2xl sm:text-3xl font-bold text-white">
              {block.value.toString().padStart(2, "0")}
            </div>
            <div className="text-xs text-slate-400 mt-1">{block.label}</div>
          </div>
          {index < timeBlocks.length - 1 && (
            <span className="text-2xl font-bold text-slate-600">:</span>
          )}
        </div>
      ))}
    </div>
  );
}

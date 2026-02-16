export function TokenStats() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/50 rounded-2xl p-4 text-center">
        <div className="text-xs text-slate-400 mb-1">$REEL Price</div>
        <div className="text-2xl font-bold text-white">$0.0042</div>
        <div className="text-xs text-green-400">+12.5%</div>
      </div>
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/50 rounded-2xl p-4 text-center">
        <div className="text-xs text-slate-400 mb-1">Total Burned</div>
        <div className="text-2xl font-bold text-white">65.4M</div>
        <div className="text-xs text-green-400">6.5% of supply</div>
      </div>
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/50 rounded-2xl p-4 text-center">
        <div className="text-xs text-slate-400 mb-1">Market Cap</div>
        <div className="text-2xl font-bold text-white">$4.2M</div>
        <div className="text-xs text-green-400">+8.3%</div>
      </div>
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/50 rounded-2xl p-4 text-center">
        <div className="text-xs text-slate-400 mb-1">Holders</div>
        <div className="text-2xl font-bold text-white">2,847</div>
        <div className="text-xs text-green-400">+156 today</div>
      </div>
    </div>
  );
}

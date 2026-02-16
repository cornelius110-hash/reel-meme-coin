"use client";

import Link from "next/link";
import { Film, Twitter, MessageCircle, Github } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/50 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Film className="w-6 h-6 text-orange-400" />
              <span className="text-xl font-bold text-white">$REEL</span>
            </div>
            <p className="text-slate-400 max-w-sm mb-6">
              Burn tokens. Make reels. This is REEL. A collaborative AI-generated movie 
              powered by the community.
            </p>
            <div className="flex items-center gap-4">
              <a
                href="https://twitter.com/reeltoken"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-slate-800/50 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a
                href="https://discord.gg/reel"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-slate-800/50 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
              <a
                href="https://github.com/reel-movie"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 bg-slate-800/50 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <Github className="w-5 h-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Platform</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/round" className="text-slate-400 hover:text-white transition-colors">
                  Current Round
                </Link>
              </li>
              <li>
                <Link href="/movies" className="text-slate-400 hover:text-white transition-colors">
                  Movies
                </Link>
              </li>
              <li>
                <Link href="/leaderboard" className="text-slate-400 hover:text-white transition-colors">
                  Leaderboard
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="text-slate-400 hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Resources</h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="https://docs.reel.movie"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Documentation
                </a>
              </li>
              <li>
                <a
                  href="https://solscan.io/token/REEL"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Token Contract
                </a>
              </li>
              <li>
                <a
                  href="https://dexscreener.com/solana/reel"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Chart
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-800/50 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-slate-500 text-sm">
            © 2026 $REEL. All rights reserved. This is REEL.
          </p>
          <p className="text-slate-600 text-sm">
            Built on Solana • Powered by Community
          </p>
        </div>
      </div>
    </footer>
  );
}

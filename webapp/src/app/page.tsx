"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Film, Flame, Trophy, Zap, ArrowRight, Play, Users } from "lucide-react";
import { TokenStats } from "@/components/TokenStats";
import { CountdownTimer } from "@/components/CountdownTimer";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <section className="relative pt-20 pb-32 overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="text-center"
          >
            <motion.div variants={itemVariants} className="mb-8">
              <Link
                href="/round"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-medium hover:bg-orange-500/20 transition-colors"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                </span>
                Round 3 is Live
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>

            <motion.h1 variants={itemVariants} className="text-5xl sm:text-7xl font-bold tracking-tight mb-6">
              <span className="text-white">Burn Tokens.</span>
              <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 via-pink-500 to-purple-600">Make Reels.</span>
              <br />
              <span className="text-white">This is REEL.</span>
            </motion.h1>

            <motion.p variants={itemVariants} className="text-xl text-slate-400 max-w-2xl mx-auto mb-10">
              A collaborative AI-generated movie where token holders burn $REEL to submit video prompts.
              Community votes on which clips make the final cut.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link
                href="/submit"
                className="group flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-orange-500 to-pink-600 rounded-xl font-semibold text-white hover:opacity-90 transition-all"
              >
                <Flame className="w-5 h-5" />
                Submit Prompt
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/movies"
                className="flex items-center gap-2 px-8 py-4 bg-slate-800/50 border border-slate-700 rounded-xl font-semibold text-white hover:bg-slate-800 transition-all"
              >
                <Play className="w-5 h-5" />
                Watch Movies
              </Link>
            </motion.div>

            <motion.div variants={itemVariants}>
              <TokenStats />
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="py-20 border-t border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/50 rounded-2xl p-8 md:p-12">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Zap className="w-6 h-6 text-orange-400" />
                  <span className="text-orange-400 font-semibold">Current Round</span>
                </div>
                <h2 className="text-3xl font-bold text-white mb-4">Round 3: "Cyberpunk Cafe"</h2>
                <p className="text-slate-400 mb-6">
                  A neon-lit dystopian coffee shop where androids serve espresso to time travelers.
                </p>
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Film className="w-4 h-4" />
                    24 clips submitted
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Users className="w-4 h-4" />
                    156 voters
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Flame className="w-4 h-4 text-orange-400" />
                    240K $REEL burned
                  </div>
                </div>
              </div>
              <div className="text-center">
                <p className="text-sm text-slate-400 mb-4">Voting ends in</p>
                <CountdownTimer targetDate={new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)} />
                <Link
                  href="/vote"
                  className="mt-8 inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl font-semibold text-white hover:opacity-90 transition-all"
                >
                  <Trophy className="w-5 h-5" />
                  Vote Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

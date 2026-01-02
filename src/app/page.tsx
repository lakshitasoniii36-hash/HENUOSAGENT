'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Bot,
  Newspaper,
  Plane,
  GraduationCap,
  Trophy,
  BarChart3,
} from 'lucide-react';

const agents = [
  {
    id: 'contextual-rag',
    name: 'Contextual RAG Agent',
    description: 'Intelligent document analysis with advanced retrieval-augmented generation',
    icon: Bot,
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'news-podcast',
    name: 'AI News & Podcast',
    description: 'Curated news aggregation and podcast content generation',
    icon: Newspaper,
    color: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'travel-agent',
    name: 'AI Travel Agent',
    description: 'Personalized travel planning with memory-enhanced recommendations',
    icon: Plane,
    color: 'from-green-500 to-emerald-500',
  },
  {
    id: 'teaching-agent',
    name: 'AI Teaching Team',
    description: 'Multi-agent teaching system for personalized learning',
    icon: GraduationCap,
    color: 'from-orange-500 to-red-500',
  },
  {
    id: 'chess-agent',
    name: 'AI Chess Agent',
    description: 'Strategic chess analysis and move prediction',
    icon: Trophy,
    color: 'from-indigo-500 to-purple-500',
  },
  {
    id: 'data-analysis',
    name: 'AI Data Analysis',
    description: 'Advanced data processing and insights generation',
    icon: BarChart3,
    color: 'from-yellow-500 to-orange-500',
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: 'easeOut',
    },
  },
};

export default function Home() {
  return (
    <div className="min-h-screen">
      <main className="container mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h1 className="text-6xl font-bold mb-4 bg-gradient-to-r from-white via-purple-200 to-purple-400 bg-clip-text text-transparent">
            AI Automation Platform
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Unleash the power of intelligent automation with our suite of AI agents
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {agents.map((agent) => {
            const Icon = agent.icon;
            return (
              <motion.div key={agent.id} variants={itemVariants}>
                <Link href={`/automation/${agent.id}`}>
                  <div className="glassmorphism rounded-2xl p-8 hover:scale-105 transition-all duration-300 cursor-pointer group h-full">
                    <div
                      className={`w-16 h-16 rounded-xl bg-gradient-to-br ${agent.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}
                    >
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-3">
                      {agent.name}
                    </h3>
                    <p className="text-gray-400 mb-6">{agent.description}</p>
                    <button className="px-6 py-3 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300">
                      Explore Automation
                    </button>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="mt-16 text-center"
        >
          <Link
            href="/henu-os"
            className="inline-block px-8 py-4 rounded-full glassmorphism text-purple-300 font-semibold hover:glow-purple transition-all duration-300"
          >
            Learn about HENU OS
          </Link>
          <Link
            href="/contact"
            className="inline-block ml-4 px-8 py-4 rounded-full glassmorphism text-purple-300 font-semibold hover:glow-purple transition-all duration-300"
          >
            Contact Us
          </Link>
        </motion.div>
      </main>
    </div>
  );
}

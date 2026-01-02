'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Cpu, Zap, Shield, Globe } from 'lucide-react';

const features = [
  {
    icon: Cpu,
    title: 'Advanced AI Integration',
    description: 'Built from the ground up with AI-first architecture for seamless automation',
  },
  {
    icon: Zap,
    title: 'Lightning Performance',
    description: 'Optimized for speed with edge computing and distributed processing',
  },
  {
    icon: Shield,
    title: 'Enterprise Security',
    description: 'Bank-level encryption and security protocols to protect your data',
  },
  {
    icon: Globe,
    title: 'Universal Compatibility',
    description: 'Works across all platforms and integrates with existing systems',
  },
];

export default function HenuOSPage() {
  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-purple-400 hover:text-purple-300 mb-8"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-4xl mx-auto"
        >
          <div className="text-center mb-16">
            <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-white via-purple-200 to-purple-400 bg-clip-text text-transparent">
              HENU OS
            </h1>
            <p className="text-2xl text-purple-300 mb-4">
              The Future of Operating Systems
            </p>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              A revolutionary AI-powered operating system designed for the modern era of automation and intelligent computing
            </p>
          </div>

          <div className="glassmorphism rounded-2xl p-12 mb-12">
            <h2 className="text-3xl font-bold text-white mb-6">What is HENU OS?</h2>
            <div className="space-y-4 text-gray-300 text-lg leading-relaxed">
              <p>
                HENU OS represents a paradigm shift in operating system design, built specifically for AI automation and intelligent workflows. Unlike traditional operating systems, HENU OS places artificial intelligence at its core, enabling seamless integration with AI agents and automation tools.
              </p>
              <p>
                Designed for developers, enterprises, and AI enthusiasts, HENU OS provides a robust foundation for building, deploying, and managing AI-powered applications at scale. The system architecture prioritizes performance, security, and extensibility.
              </p>
              <p>
                With native support for machine learning frameworks, distributed computing, and real-time data processing, HENU OS empowers users to harness the full potential of modern AI technologies without the complexity of traditional infrastructure management.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-12">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 + 0.3, duration: 0.5 }}
                  className="glassmorphism rounded-xl p-8"
                >
                  <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-6">
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-gray-400">{feature.description}</p>
                </motion.div>
              );
            })}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.5 }}
            className="text-center"
          >
            <a
              href="https://henuos.netlify.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300"
            >
              Visit Official Website
              <ExternalLink className="w-5 h-5" />
            </a>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

'use client';
import { motion } from 'framer-motion';
import { 
  Zap, 
  Globe2,
  Network,
  Building2,
  TrendingUp,
  Award,
  Users,
  MapPin,
  ArrowRight,
  CheckCircle2,
  BarChart3,
  Lightbulb,
  Shield,
  Activity,
  Radio,
  Satellite
} from 'lucide-react';
import { NumberTicker } from '@/components/ui/number-ticker';
import { AuroraText } from '@/components/ui/aurora-text';
import { ScrollProgress } from '@/components/ui/scroll-progress';
import { Particles } from '@/components/ui/particles';
import { Globe } from '@/components/ui/globe';

export default function LandingPage() {
  const stats = [
    { 
      number: 180864, 
      label: 'Circuit km Transmission Lines', 
      icon: Network,
      suffix: ' km',
      description: 'Nationwide power transmission network'
    },
    { 
      number: 287, 
      label: 'Substations', 
      icon: Building2,
      description: 'Strategic power distribution hubs'
    },
    { 
      number: 581831, 
      label: 'MVA Transformation Capacity', 
      icon: Zap,
      suffix: ' MVA',
      description: 'Massive power handling capability'
    },
    { 
      number: 99.8, 
      label: 'System Availability %', 
      icon: Activity,
      suffix: '%',
      decimalPlaces: 1,
      description: 'Exceptional reliability record'
    },
    { 
      number: 8300, 
      label: 'Employees', 
      icon: Users,
      description: 'Dedicated professionals'
    },
    { 
      number: 20, 
      label: 'Countries Served', 
      icon: Globe2,
      suffix: '+',
      description: 'Global consultancy footprint'
    }
  ];

  const businessSegments = [
    {
      title: 'Transmission',
      description: 'Building, owning, operating, and maintaining Extra-High Voltage (EHV) and High Voltage (HV) transmission systems (both AC and HVDC).',
      icon: Network,
      gradient: 'from-blue-500 to-cyan-500',
      stats: [
        '~180,864 circuit km',
        '~287 substations',
        '~581,831 MVA capacity',
        '99.8%+ availability'
      ],
      features: [
        'Green Energy Corridors',
        'Ultra-mega solar park evacuation',
        'Inter-state & inter-regional links',
        'International grid connections'
      ]
    },
    {
      title: 'Consultancy',
      description: 'Expert services in planning, design, engineering, load dispatch, project management, and operation & maintenance.',
      icon: Lightbulb,
      gradient: 'from-purple-500 to-pink-500',
      stats: [
        '20+ countries',
        'International expertise',
        'Smart grid consulting',
        'EV-charging solutions'
      ],
      features: [
        'Capacity building',
        'Regulatory advisory',
        'Technical expertise',
        'Global partnerships'
      ]
    },
    {
      title: 'Telecom',
      description: 'PAN-India overhead optical fiber network through PowerTel subsidiary, leveraging transmission infrastructure.',
      icon: Radio,
      gradient: 'from-orange-500 to-red-500',
      stats: [
        'Optical Ground Wire',
        'PAN-India coverage',
        'MPLS-VPN services',
        'Mobile infrastructure'
      ],
      features: [
        'Lease lines',
        'Data services',
        'Infrastructure sharing',
        'Grid modernization'
      ]
    }
  ];

  const achievements = [
    {
      title: 'Maharatna Status',
      description: 'Central Public Sector Undertaking under Ministry of Power',
      icon: Award
    },
    {
      title: 'AAA Credit Rating',
      description: 'CRISIL AAA, ICRA AAA domestically; BBB/Baa3 internationally',
      icon: Shield
    },
    {
      title: 'Global Recognition',
      description: 'Consistently rated "Excellent" in MoU with Ministry of Power',
      icon: TrendingUp
    }
  ];

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      <ScrollProgress />
      
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950"></div>
        <Particles 
          className="opacity-40"
          quantity={80}
          color="#3b82f6"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.15),transparent_50%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.15),transparent_50%)]"></div>
        <div 
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }}
        ></div>
      </div>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 pt-20">
        <div className="max-w-7xl mx-auto w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center space-y-8"
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-xl border border-white/10"
            >
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-300">Maharatna PSU • Ministry of Power, Government of India</span>
            </motion.div>

            {/* Main Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight"
            >
              <AuroraText className="block text-6xl sm:text-7xl md:text-8xl lg:text-9xl">
                POWERGRID
              </AuroraText>
              <span className="block mt-4 text-2xl sm:text-3xl md:text-4xl text-gray-300 font-light">
                Power Grid Corporation of India Limited
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="text-lg sm:text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed"
            >
              World-class integrated transmission company with dominant leadership in emerging power markets. 
              Ensuring reliability, safety, and economy for India&apos;s energy future.
            </motion.p>

            {/* Key Stats Grid */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.8 }}
              className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 pt-16 max-w-6xl mx-auto"
            >
              {stats.slice(0, 6).map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.9 + index * 0.1 }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    className="group relative p-6 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 hover:border-white/20 transition-all duration-300"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-500/10 opacity-0 group-hover:opacity-100 rounded-2xl transition-opacity"></div>
                    <div className="relative">
                      <Icon className="w-6 h-6 text-blue-400 mb-3" />
                      <div className="text-2xl sm:text-3xl font-bold text-white mb-1">
                        <NumberTicker 
                          value={stat.number} 
                          className="text-white"
                          decimalPlaces={stat.decimalPlaces || 0}
                        />
                        {stat.suffix && <span className="text-lg">{stat.suffix}</span>}
                      </div>
                      <div className="text-xs sm:text-sm text-gray-400 font-medium">
                        {stat.label}
                      </div>
                      <div className="text-xs text-gray-500 mt-1 hidden group-hover:block">
                        {stat.description}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </motion.div>
        </div>

        {/* Floating Elements */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </section>

      {/* Business Segments Section */}
      <section className="relative py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6">
              <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Our Business
              </span>
              <span className="block mt-2 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                Segments
              </span>
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Three core verticals driving India&apos;s power infrastructure forward
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {businessSegments.map((segment, index) => {
              const Icon = segment.icon;
              return (
                <motion.div
                  key={segment.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.2, duration: 0.6 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  className="group relative p-8 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 hover:border-white/20 transition-all duration-300 overflow-hidden"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${segment.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                  <div className="relative">
                    <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${segment.gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-semibold text-white mb-3">{segment.title}</h3>
                    <p className="text-gray-400 leading-relaxed mb-6">{segment.description}</p>
                    
                    <div className="space-y-3">
                      <div className="text-sm font-semibold text-gray-300 mb-2">Key Metrics:</div>
                      {segment.stats.map((stat, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-gray-400">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>{stat}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 pt-6 border-t border-white/10">
                      <div className="text-sm font-semibold text-gray-300 mb-2">Features:</div>
                      <div className="flex flex-wrap gap-2">
                        {segment.features.map((feature, i) => (
                          <span key={i} className="px-3 py-1 rounded-full bg-white/5 text-xs text-gray-400 border border-white/10">
                            {feature}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Vision & Mission Section */}
      <section className="relative py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative p-8 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10"
            >
              <h3 className="text-3xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Our Vision
              </h3>
              <p className="text-lg text-gray-300 leading-relaxed">
                To be a world-class, integrated, global transmission company with dominant leadership in emerging power markets, 
                while ensuring reliability, safety, and economy.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative p-8 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10"
            >
              <h3 className="text-3xl font-bold mb-6 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Our Mission
              </h3>
              <ul className="space-y-4 text-gray-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-1 flex-shrink-0" />
                  <span>Deliver superior capital project management & operational standards</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-1 flex-shrink-0" />
                  <span>Expand global footprint and value generation in emerging markets</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-1 flex-shrink-0" />
                  <span>Foster innovation, continuous improvement, and technological leadership</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-1 flex-shrink-0" />
                  <span>Empower the next generation of professionals</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-1 flex-shrink-0" />
                  <span>Uphold high standards in health, safety, environment, and security</span>
                </li>
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Global Reach Section */}
      <section className="relative py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl sm:text-5xl font-bold mb-6">
              <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Global
              </span>
              <span className="block mt-2 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Reach & Impact
              </span>
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Serving 20+ countries with technical consultancy expertise
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative h-[500px]"
            >
              <Globe className="h-full w-full" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="space-y-6"
            >
              <div className="p-6 rounded-xl bg-white/5 backdrop-blur-xl border border-white/10">
                <h3 className="text-2xl font-semibold text-white mb-4 flex items-center gap-3">
                  <Globe2 className="w-6 h-6 text-blue-400" />
                  International Consultancy
                </h3>
                <p className="text-gray-400 mb-4">
                  POWERGRID exports its technical expertise to over 20 countries, 
                  driving cross-border energy partnerships and capacity building.
                </p>
                <ul className="space-y-2">
                  {[
                    'Planning & Design Services',
                    'Project Management',
                    'Load Dispatch Solutions',
                    'Operation & Maintenance',
                    'Smart Grid Implementation',
                    'EV-Charging Infrastructure'
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 rounded-xl bg-white/5 backdrop-blur-xl border border-white/10">
                <h3 className="text-2xl font-semibold text-white mb-4 flex items-center gap-3">
                  <Network className="w-6 h-6 text-purple-400" />
                  National Infrastructure
                </h3>
                <p className="text-gray-400">
                  Managing India&apos;s critical inter-state and inter-regional transmission systems, 
                  forming the backbone of the national power grid.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Strategic Importance Section */}
      <section className="relative py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl sm:text-5xl font-bold mb-6">
              <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Strategic Importance
              </span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: 'National Grid Backbone',
                description: 'Managing large share of inter-state and inter-regional transmission systems',
                icon: Network
              },
              {
                title: 'Green Energy Transition',
                description: 'Integrating renewable energy via Green Energy Corridors',
                icon: Zap
              },
              {
                title: 'Digital & Smart Grids',
                description: 'Pushing smart grid implementation and advanced grid controls',
                icon: Activity
              },
              {
                title: 'Global Reach',
                description: 'Exporting technical consultancy expertise to 20+ countries',
                icon: Globe2
              }
            ].map((item, index) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="p-6 rounded-xl bg-white/5 backdrop-blur-xl border border-white/10 hover:border-white/20 transition-all"
                >
                  <Icon className="w-8 h-8 text-blue-400 mb-4" />
                  <h4 className="text-lg font-semibold text-white mb-2">{item.title}</h4>
                  <p className="text-sm text-gray-400">{item.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Achievements Section */}
      <section className="relative py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl sm:text-5xl font-bold mb-6">
              <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Recognition &
              </span>
              <span className="block mt-2 bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">
                Achievements
              </span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {achievements.map((achievement, index) => {
              const Icon = achievement.icon;
              return (
                <motion.div
                  key={achievement.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.2, duration: 0.6 }}
                  whileHover={{ y: -4 }}
                  className="p-8 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 hover:border-white/20 transition-all duration-300 text-center"
                >
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center mx-auto mb-6">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">{achievement.title}</h3>
                  <p className="text-gray-400">{achievement.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative py-12 px-4 sm:px-6 lg:px-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <h4 className="text-lg font-semibold text-white mb-4">About POWERGRID</h4>
              <p className="text-sm text-gray-400">
                Central Public Sector Undertaking (Maharatna) under the Ministry of Power, 
                Government of India. Founded in 1989.
              </p>
            </div>
            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Headquarters</h4>
              <div className="flex items-start gap-2 text-sm text-gray-400">
                <MapPin className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <span>Gurugram, Haryana, India</span>
              </div>
            </div>
            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Ownership</h4>
              <p className="text-sm text-gray-400">
                ~51.34% held by Government of India; rest by public and institutional investors.
              </p>
            </div>
          </div>
          <div className="text-center pt-8 border-t border-white/10">
            <p className="text-gray-400">
              © 2025 Power Grid Corporation of India Limited. All rights reserved.
            </p>
            <p className="text-sm text-gray-500 mt-2">
              powergrid.in
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

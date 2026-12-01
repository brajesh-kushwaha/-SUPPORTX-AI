import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';
import {
  ShoppingCart,
  Bot,
  Package,
  Cloud,
  ShoppingBag,
  Database,
  MessageSquare,
} from 'lucide-react';

const FLOATING_NODES = [
  {
    Icon: ShoppingCart,
    label: 'Cart',
    x: '7%',
    y: '17%',
    delay: 0,
    color: 'text-cyan-600 border-cyan-200/90 bg-[#DDFBFF]/90 shadow-[0_12px_30px_rgba(6,214,232,0.16)]',
  },
  {
    Icon: Bot,
    label: 'AI Chatbot',
    x: '85%',
    y: '16%',
    delay: 0.6,
    color: 'text-purple-600 border-purple-200/90 bg-purple-50/90 shadow-[0_12px_30px_rgba(139,44,245,0.14)]',
  },
  {
    Icon: Package,
    label: 'Product Box',
    x: '10%',
    y: '71%',
    delay: 1.1,
    color: 'text-sky-600 border-sky-200/90 bg-[#E5F0FF]/90 shadow-[0_12px_30px_rgba(71,117,255,0.16)]',
  },
  {
    Icon: Cloud,
    label: 'Cloud',
    x: '86%',
    y: '68%',
    delay: 0.3,
    color: 'text-cyan-600 border-cyan-200/90 bg-[#DDFBFF]/90 shadow-[0_12px_30px_rgba(6,214,232,0.16)]',
  },
  {
    Icon: ShoppingBag,
    label: 'Shop',
    x: '19%',
    y: '43%',
    delay: 1.5,
    color: 'text-purple-600 border-purple-200/90 bg-purple-50/90 shadow-[0_12px_30px_rgba(139,44,245,0.14)]',
    hideTablet: true,
  },
  {
    Icon: Database,
    label: 'Database',
    x: '78%',
    y: '42%',
    delay: 0.9,
    color: 'text-blue-600 border-blue-200/90 bg-[#E5F0FF]/90 shadow-[0_12px_30px_rgba(71,117,255,0.14)]',
    hideTablet: true,
  },
  {
    Icon: MessageSquare,
    label: 'Support',
    x: '50%',
    y: '9%',
    delay: 1.8,
    color: 'text-cyan-600 border-cyan-200/90 bg-white/90 shadow-[0_10px_26px_rgba(6,214,232,0.14)]',
    hideTablet: true,
  },
];

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 43 + 7) % 94}%`,
  top: `${(i * 29 + 11) % 90}%`,
  size: i % 3 === 0 ? 5 : 3,
  duration: 4.5 + (i % 4),
  delay: (i % 6) * 0.4,
}));

export function Futuristic3DBackground() {
  const reduced = useReducedMotion();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 70, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 70, damping: 20 });

  const layerX = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);
  const layerY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [2.5, -2.5]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-2.5, 2.5]);

  useEffect(() => {
    if (reduced) return;
    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX / window.innerWidth - 0.5);
      mouseY.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [mouseX, mouseY, reduced]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#F8FAFF]"
      style={{ perspective: '1200px' }}
    >
      {/* Light White + Cyan + Sky-Blue Gradient & Edge Ambient Glows */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(circle at 12% 14%, rgba(221, 251, 255, 0.95) 0%, transparent 48%)',
            'radial-gradient(circle at 88% 18%, rgba(229, 240, 255, 0.95) 0%, transparent 48%)',
            'radial-gradient(circle at 85% 86%, rgba(6, 214, 232, 0.16) 0%, transparent 45%)',
            'radial-gradient(circle at 14% 88%, rgba(139, 44, 245, 0.08) 0%, transparent 42%)',
            'linear-gradient(135deg, #F8FAFF 0%, #DDFBFF 48%, #E5F0FF 100%)',
          ].join(', '),
        }}
      />

      {/* Edge Cyan Glow Highlights */}
      <div className="absolute -top-28 -left-28 w-96 h-96 rounded-full bg-cyan-300/25 blur-3xl" />
      <div className="absolute -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-sky-300/25 blur-3xl" />

      {/* Large Concentric Circular Lines */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
          className="w-[460px] h-[460px] sm:w-[680px] sm:h-[680px] lg:w-[860px] lg:h-[860px] rounded-full border border-cyan-400/25 border-dashed flex items-center justify-center"
        >
          <div className="w-[340px] h-[340px] sm:w-[520px] sm:h-[520px] lg:w-[660px] lg:h-[660px] rounded-full border border-sky-300/35 flex items-center justify-center">
            <div className="w-[240px] h-[240px] sm:w-[370px] sm:h-[370px] lg:w-[470px] lg:h-[470px] rounded-full border border-cyan-300/35" />
          </div>
        </motion.div>

        <motion.div
          animate={reduced ? undefined : { scale: [1, 1.035, 1], opacity: [0.35, 0.65, 0.35] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-[560px] h-[560px] sm:w-[820px] sm:h-[820px] lg:w-[1060px] lg:h-[1060px] rounded-full border border-cyan-300/25"
        />
      </div>

      {/* Parallax Floating Decorative Icons + Subtle Network Nodes */}
      <motion.div
        className="absolute inset-0"
        style={reduced ? undefined : { x: layerX, y: layerY, rotateX, rotateY }}
      >
        <svg className="hidden md:block absolute inset-0 w-full h-full opacity-45" viewBox="0 0 1200 800" fill="none">
          <defs>
            <linearGradient id="sx-light-net" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06D6E8" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#4775FF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#8B2CF5" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <path
            d="M110 155 L260 345 L600 95 L960 140 L930 340 L1050 540 M150 580 L260 345 M930 340 L600 95"
            stroke="url(#sx-light-net)"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
        </svg>

        {FLOATING_NODES.map(({ Icon, x, y, delay, color, hideTablet }) => (
          <motion.div
            key={x + y}
            style={{ left: x, top: y }}
            className={`absolute ${hideTablet ? 'hidden lg:flex' : 'hidden sm:flex'} items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border backdrop-blur-md ${color}`}
            animate={
              reduced
                ? undefined
                : {
                    y: [-8, 8, -8],
                    rotateZ: [-2.5, 2.5, -2.5],
                  }
            }
            transition={{
              duration: 6 + delay,
              repeat: Infinity,
              ease: 'easeInOut',
              delay,
            }}
          >
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
          </motion.div>
        ))}

        {PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            style={{ left: p.left, top: p.top, width: p.size, height: p.size }}
            className="hidden sm:block absolute rounded-full bg-cyan-400/50 shadow-[0_0_8px_rgba(6,214,232,0.45)]"
            animate={
              reduced
                ? undefined
                : {
                    y: [0, -18, 0],
                    opacity: [0.25, 0.75, 0.25],
                  }
            }
            transition={{
              duration: p.duration,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: p.delay,
            }}
          />
        ))}
      </motion.div>
    </div>
  );
}

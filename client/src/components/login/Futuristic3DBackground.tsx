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
  { Icon: ShoppingCart, label: 'Cart', x: '8%', y: '18%', delay: 0, depth: 24, color: 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10' },
  { Icon: Bot, label: 'AI Core', x: '84%', y: '16%', delay: 0.6, depth: 32, color: 'text-purple-300 border-purple-400/30 bg-purple-500/10' },
  { Icon: Package, label: 'Orders', x: '12%', y: '72%', delay: 1.1, depth: 20, color: 'text-indigo-300 border-indigo-400/30 bg-indigo-500/10' },
  { Icon: Cloud, label: 'Cloud', x: '88%', y: '68%', delay: 0.3, depth: 28, color: 'text-sky-300 border-sky-400/30 bg-sky-500/10' },
  { Icon: ShoppingBag, label: 'Shop', x: '20%', y: '44%', delay: 1.5, depth: 18, color: 'text-violet-300 border-violet-400/30 bg-violet-500/10', hideTablet: true },
  { Icon: Database, label: 'Data', x: '78%', y: '42%', delay: 0.9, depth: 22, color: 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10', hideTablet: true },
  { Icon: MessageSquare, label: 'Support', x: '50%', y: '10%', delay: 1.8, depth: 16, color: 'text-fuchsia-300 border-fuchsia-400/30 bg-fuchsia-500/10', hideTablet: true },
];

const PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(i * 43 + 7) % 96}%`,
  top: `${(i * 29 + 11) % 92}%`,
  size: i % 3 === 0 ? 3 : 2,
  duration: 4 + (i % 5),
  delay: (i % 6) * 0.4,
}));

export function Futuristic3DBackground() {
  const reduced = useReducedMotion();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 70, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 70, damping: 20 });

  const layerX = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);
  const layerY = useTransform(smoothY, [-0.5, 0.5], [-14, 14]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4, -4]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-4, 4]);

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
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#050816]"
      style={{ perspective: '1200px' }}
    >
      {/* Purple, Electric Blue & Cyan Volumetric Glows */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(circle at 20% 20%, rgba(139, 92, 246, 0.28) 0%, transparent 46%)',
            'radial-gradient(circle at 80% 25%, rgba(37, 99, 235, 0.26) 0%, transparent 45%)',
            'radial-gradient(circle at 50% 85%, rgba(6, 182, 212, 0.22) 0%, transparent 50%)',
          ].join(', '),
        }}
      />

      {/* Subtle 3D Perspective Grid Floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[48vh] opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56, 189, 248, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.22) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          transform: 'rotateX(65deg) translateY(20%)',
          transformOrigin: 'bottom center',
          maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
        }}
      />

      {/* Parallax 3D Network + Floating Technology Icons */}
      <motion.div
        className="absolute inset-0"
        style={reduced ? undefined : { x: layerX, y: layerY, rotateX, rotateY }}
      >
        {/* Network Connection Nodes SVG */}
        <svg className="hidden md:block absolute inset-0 w-full h-full opacity-35" viewBox="0 0 1200 800" fill="none">
          <defs>
            <linearGradient id="sx-net-line" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.5" />
              <stop offset="50%" stopColor="#a855f7" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <path
            d="M110 160 L260 350 L600 100 L960 140 L930 340 L1050 540 M150 580 L260 350 M930 340 L600 100"
            stroke="url(#sx-net-line)"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          {[
            [110, 160],
            [260, 350],
            [600, 100],
            [960, 140],
            [930, 340],
            [1050, 540],
            [150, 580],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#38bdf8" opacity="0.7" />
          ))}
        </svg>

        {/* Floating 3D Technology Icons */}
        {FLOATING_NODES.map(({ Icon, x, y, delay, color, hideTablet }) => (
          <motion.div
            key={x + y}
            style={{ left: x, top: y }}
            className={`absolute ${hideTablet ? 'hidden lg:flex' : 'hidden md:flex'} items-center justify-center w-14 h-14 rounded-2xl border backdrop-blur-md shadow-lg shadow-purple-950/40 ${color}`}
            animate={
              reduced
                ? undefined
                : {
                    y: [-10, 10, -10],
                    rotateZ: [-3, 3, -3],
                    rotateY: [-8, 8, -8],
                  }
            }
            transition={{
              duration: 6 + delay,
              repeat: Infinity,
              ease: 'easeInOut',
              delay,
            }}
          >
            <Icon className="w-6 h-6" />
          </motion.div>
        ))}

        {/* Continuous Subtle Particles */}
        {PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            style={{ left: p.left, top: p.top, width: p.size, height: p.size }}
            className="absolute rounded-full bg-cyan-300/70 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
            animate={
              reduced
                ? undefined
                : {
                    y: [0, -24, 0],
                    opacity: [0.25, 0.9, 0.25],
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

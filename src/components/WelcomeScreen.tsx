import { motion, AnimatePresence } from 'framer-motion';
import { useMemo } from 'react';

interface WelcomeScreenProps {
  onEnter: () => void;
  visible: boolean;
}

export default function WelcomeScreen({ onEnter, visible }: WelcomeScreenProps) {
  // Generate random particles
  const particles = useMemo(() =>
    Array.from({ length: 12 }, (_, i) => ({
      id: i,
      left: `${8 + Math.random() * 84}%`,
      size: 2 + Math.random() * 4,
      duration: 8 + Math.random() * 10,
      delay: Math.random() * 8,
    })),
  []);

  // Steam wisps
  const wisps = useMemo(() =>
    Array.from({ length: 5 }, (_, i) => ({
      id: i,
      left: -10 + i * 5,
      duration: 3 + Math.random() * 2,
      delay: Math.random() * 3,
    })),
  []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="welcome-screen"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        >
          {/* Background gradient */}
          <div className="welcome-bg" />

          {/* Grain texture */}
          <div className="welcome-grain" />

          {/* Floating particles */}
          <div className="particles-container">
            {particles.map(p => (
              <div
                key={p.id}
                className="particle"
                style={{
                  left: p.left,
                  width: p.size,
                  height: p.size,
                  animationDuration: `${p.duration}s`,
                  animationDelay: `${p.delay}s`,
                }}
              />
            ))}
          </div>

          {/* Steam wisps */}
          <div className="steam-wisps">
            {wisps.map(w => (
              <div
                key={w.id}
                className="wisp"
                style={{
                  left: w.left,
                  animationDuration: `${w.duration}s`,
                  animationDelay: `${w.delay}s`,
                }}
              />
            ))}
          </div>

          {/* Logo with animation */}
          <motion.img
            src="/images/LOGO.png"
            alt="A M Gallery"
            className="welcome-logo"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.2, 0, 0, 1], delay: 0.3 }}
            style={{
              filter: 'brightness(0) invert(1)',
              // Subtle glow
              WebkitFilter: 'brightness(0) invert(1) drop-shadow(0 0 40px rgba(184,151,106,0.15))',
            }}
          />

          {/* Welcome text */}
          <motion.div
            className="welcome-text"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.2, 0, 0, 1], delay: 0.9 }}
          >
            <div className="welcome-text-ar">أهلاً بك في قائمتنا</div>
            <div className="welcome-text-en">Welcome to our Menu</div>
          </motion.div>

          {/* Enter button */}
          <motion.button
            className="welcome-btn"
            onClick={onEnter}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.2, 0, 0, 1], delay: 1.4 }}
            whileTap={{ scale: 0.96 }}
          >
            <span className="welcome-btn-ar">تصفح القائمة</span>
            <span className="welcome-btn-en">Browse Menu</span>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

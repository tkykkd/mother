import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useInView } from 'motion/react';
import { Music, Play, Pause, ChevronDown, Heart, History, MapPin, Feather, Sparkles } from 'lucide-react';

interface SectionProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
}

const Section = ({ children, className = '', id }: SectionProps) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: false, amount: 0.3 });

  return (
    <section
      ref={ref}
      id={id}
      className={`min-h-screen flex flex-col items-center justify-center relative px-6 py-20 ${className}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-3xl w-full text-center"
      >
        {children}
      </motion.div>
    </section>
  );
};

const AudioPlayer = () => {
  const [voicePlaying, setVoicePlaying] = React.useState(false);
  const [bgMusicPlaying, setBgMusicPlaying] = React.useState(false);
  const [bgVolume, setBgVolume] = React.useState(35);
  const bgAudioRef = useRef<HTMLAudioElement>(null);
  const voiceAudioRef = useRef<HTMLAudioElement>(null);
  const bgAudioContextRef = useRef<AudioContext | null>(null);
  const bgGainNodeRef = useRef<GainNode | null>(null);
  const bgSourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);

  const applyBgVolume = React.useCallback((volume: number) => {
    const normalized = volume / 100;
    const audio = bgAudioRef.current;
    if (audio) {
      audio.volume = normalized;
    }
    if (bgGainNodeRef.current) {
      bgGainNodeRef.current.gain.value = normalized;
    }
  }, []);

  const ensureMobileVolumeControl = React.useCallback(() => {
    const audio = bgAudioRef.current;
    if (!audio || bgAudioContextRef.current) return;

    const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    const context = new Ctx();
    const source = context.createMediaElementSource(audio);
    const gainNode = context.createGain();
    source.connect(gainNode);
    gainNode.connect(context.destination);

    bgAudioContextRef.current = context;
    bgSourceNodeRef.current = source;
    bgGainNodeRef.current = gainNode;
    applyBgVolume(bgVolume);
  }, [applyBgVolume, bgVolume]);

  // Try to start BGM automatically on page load.
  // Note: browsers may block autoplay until a user gesture occurs.
  React.useEffect(() => {
    const audio = bgAudioRef.current;
    if (!audio) return;
    applyBgVolume(bgVolume);

    audio
      .play()
      .then(() => setBgMusicPlaying(true))
      .catch(() => {
        // Autoplay blocked; user can start it via the UI button.
      });
  }, [applyBgVolume, bgVolume]);

  React.useEffect(() => {
    applyBgVolume(bgVolume);
  }, [applyBgVolume, bgVolume]);

  React.useEffect(() => {
    return () => {
      if (bgAudioContextRef.current) {
        bgAudioContextRef.current.close().catch(() => {
          // Ignore cleanup errors.
        });
      }
    };
  }, []);

  const toggleBgMusic = () => {
    const audio = bgAudioRef.current;
    if (!audio) return;
    ensureMobileVolumeControl();
    if (bgAudioContextRef.current?.state === 'suspended') {
      bgAudioContextRef.current.resume().catch(() => {
        // Ignore; some browsers keep context suspended until playback starts.
      });
    }

    if (audio.paused) {
      audio
        .play()
        .then(() => setBgMusicPlaying(true))
        .catch(() => {
          // Ignore; user gesture is required.
        });
    } else {
      audio.pause();
      setBgMusicPlaying(false);
    }
  };

  const toggleVoiceMessage = () => {
    const audio = voiceAudioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.play().then(() => setVoicePlaying(true)).catch(() => {
        // Ignore playback errors from browser restrictions.
      });
    } else {
      audio.pause();
      setVoicePlaying(false);
    }
  };
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 2 }}
      className="fixed bottom-8 right-8 z-50 flex items-end gap-3"
    >
      {/* Background Music Toggle */}
      <div className="bg-[#2b2030]/78 backdrop-blur-md border border-[#f3d8ba]/30 px-3 py-2 rounded-2xl luxury-shadow flex items-center gap-2">
        <button 
          onClick={toggleBgMusic}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95 ${bgMusicPlaying ? 'text-[#ffe7cc] bg-gold-500/22' : 'text-[#bca8bc]'}`}
          title={bgMusicPlaying ? "Mute Background Music" : "Play Background Music"}
        >
          {bgMusicPlaying ? <Music size={18} className="animate-pulse" /> : <Music size={18} className="opacity-50" />}
        </button>
        <input
          type="range"
          min={0}
          max={100}
          value={bgVolume}
          onChange={(e) => setBgVolume(Number(e.target.value))}
          className="w-24 accent-[#d787b9]"
          title="BGM Volume"
        />
      </div>

      <div className="bg-[#2b2030]/78 backdrop-blur-md border border-[#f3d8ba]/30 p-4 rounded-2xl luxury-shadow flex items-center gap-4">
        <audio 
          ref={bgAudioRef}
          src="audio/happy-birthday-reverb-slow.mp3"
          loop 
        />
        <audio
          ref={voiceAudioRef}
          src="audio/voice-message-v3.mp3"
          onEnded={() => setVoicePlaying(false)}
        />
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#ffe3c8]/85 font-medium">Voice Message</span>
          <span className="text-xs text-[#f4e9f1] font-serif">Message for Alisa</span>
        </div>
        <button 
          onClick={toggleVoiceMessage}
          className="w-10 h-10 rounded-full bg-gold-500 hover:bg-gold-400 flex items-center justify-center transition-all active:scale-95 text-[#2a1d2a] shadow-[0_6px_20px_rgba(0,0,0,0.25)]"
        >
          {voicePlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
        </button>
      </div>
    </motion.div>
  );
};

export default function App() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const [started, setStarted] = React.useState(false);
  
  const handleStart = () => {
    setStarted(true);
    // Auto-trigger background music on start
    const musicIcon = document.querySelector('button[title="Play Background Music"]') as HTMLButtonElement;
    if (musicIcon) musicIcon.click();
  };
  
  return (
    <main ref={containerRef} className="relative font-sans overflow-x-hidden selection:bg-gold-500/20 selection:text-gold-100">
      {/* Start Overlay */}
      {!started && (
        <motion.div 
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-[#1a141f] flex flex-col items-center justify-center p-6 text-center"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1 }}
            className="max-w-md"
          >
            <Sparkles className="text-gold-500 mb-8 mx-auto" size={48} strokeWidth={1} />
            <h1 className="text-3xl md:text-4xl font-serif mb-4 text-gold-gradient">
              Happy 51th Birthday,<br />Alisa.
            </h1>
            <p className="text-gold-100/70 mb-12 font-serif tracking-widest text-sm uppercase">
              2026.05.09
            </p>
            <button 
              onClick={handleStart}
              className="px-12 py-4 bg-linear-to-r from-gold-700 to-gold-500 text-[#2a1d2a] font-serif text-lg rounded-full hover:scale-105 transition-transform active:scale-95 shadow-lg shadow-black/35"
            >
              รับ
            </button>
          </motion.div>
        </motion.div>
      )}
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(229,170,203,0.15),transparent)]" />
        <div className="absolute top-0 left-0 w-full h-[500px] bg-linear-to-b from-gold-900/15 to-transparent" />
      </div>

      {/* Hero Section */}
      <Section className="relative z-10 overflow-hidden">
        <motion.div
          animate={{ scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none"
        >
          <div className="w-[150%] h-[150%] bg-[radial-gradient(circle_at_center,rgba(216,132,185,0.08),transparent_70%)]" />
        </motion.div>

        <span className="text-sm tracking-[0.35em] uppercase text-gold-500/80 mb-6 block font-medium">
          Celebrating 51 Remarkable Years
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif mb-8 text-gold-gradient leading-snug md:leading-tight tracking-tight px-2">
          เสียงสายฝนที่อโศก กับท้องฟ้าที่ไร้คำลวง
        </h1>
        <p className="text-base md:text-lg font-serif text-gold-100/85 mb-12 max-w-2xl mx-auto leading-relaxed">
          &ldquo;มิถุนายน 2024 สายฝนที่ตกลงมาอย่างกะทันหันในย่านอโศก ได้เปลี่ยนโชคชะตาของเราไปตลอดกาล&rdquo;
        </p>
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-gold-500/40"
        >
          <ChevronDown size={32} strokeWidth={1} />
        </motion.div>
      </Section>

      {/* Chapter 1 */}
      <Section className="bg-[#1c1622]/62">
        <div className="mb-12 flex justify-center">
          <div className="w-px h-24 bg-linear-to-b from-transparent via-gold-500/50 to-transparent" />
        </div>
        <div className="inline-flex items-center gap-2 text-gold-500 mb-6 font-serif">
          <History size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 01</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-gold-100">Fate in the Rain</h2>
        <div className="space-y-6 text-gold-100/75 leading-loose font-serif text-lg">
          <p>
            การพบกันโดยโชคชะตา ท่ามกลางฝนที่ตกหนักในอโศก
            และวินาทีที่ผมเลือกคุณจากรูปภาพทั้ง 4 ใบ
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-01.png"
            alt="Chapter 01 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-gold-500/20"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Chapter 2 */}
      <Section className="relative">
        <div className="absolute left-0 right-0 top-0 h-px bg-linear-to-r from-transparent via-gold-500/20 to-transparent" />
        <div className="inline-flex items-center gap-2 text-gold-500 mb-6 font-serif">
          <Sparkles size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 02</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-gold-100">The Small Lie &amp; Sincerity</h2>
        <div className="space-y-6 text-gold-100/75 leading-loose font-serif text-lg">
          <p>
            คำโกหกเล็กน้อยและความจริงใจที่เปิดเผย เพราะผมไม่อยากโกหกคุณ
            การกลับมาพบกันอีกครั้งในวันรุ่งขึ้นเพื่อสารภาพความจริง
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-02.png"
            alt="Chapter 02 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-gold-500/20"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Chapter 3 */}
      <Section className="bg-[#1f1825]/76">
        <div className="inline-flex items-center gap-2 text-gold-500 mb-6 font-serif">
          <MapPin size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 03</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-gold-100">Beyond Words</h2>
        <div className="space-y-6 text-gold-100/75 leading-loose font-serif text-lg">
          <p>
            ความขัดแย้งและความเข้าใจที่ลึกซึ้ง ก้าวข้ามผ่านอารมณ์ที่แปรปรวน
            เพื่อกลับมามองลึกเข้าไปในหัวใจของกันและกันอีกครั้ง
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-03.png"
            alt="Chapter 03 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-gold-500/20"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Chapter 4 */}
      <Section>
        <div className="inline-flex items-center gap-2 text-gold-500 mb-6 font-serif">
          <Heart size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 04</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-gold-100">Forms of Affection</h2>
        <div className="space-y-6 text-gold-100/75 leading-loose font-serif text-lg">
          <p>
            ความทรงจำแห่งความรัก ความอบอุ่นจากอาหารที่ทำด้วยมือ
            และสายลมที่พัดผ่านยามเราขี่มอเตอร์ไซค์ไปอาบเอนไซม์ด้วยกัน
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-04.png"
            alt="Chapter 04 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-gold-500/20"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Chapter 5 */}
      <Section className="bg-linear-to-b from-[#1f1725] to-gold-900/20">
        <div className="inline-flex items-center gap-2 text-gold-500 mb-6 font-serif">
          <Feather size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 05</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-gold-100">Respect &amp; Prayer</h2>
        <div className="space-y-6 text-gold-100/75 leading-loose font-serif text-lg">
          <p>
            ความเคารพและคำอธิษฐานสู่อนาคต ความนับถือในตัวคุณที่เป็นคุณแม่ที่ทั้งเข้มแข็งและอ่อนโยน
            พร้อมคำมั่นสัญญาที่จะก้าวผ่านความยากลำบากไปด้วยกัน
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-05.png"
            alt="Chapter 05 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-gold-500/20"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Ending Section */}
      <Section id="ending" className="bg-[#1a141f] relative overflow-hidden">
        <div className="relative z-10">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.5 }}
            className="text-center"
          >
            <h2 className="text-3xl sm:text-4xl md:text-6xl font-serif mb-6 text-gold-gradient tracking-tight leading-tight">
              Happy 51th Birthday,<br />Alisa.
            </h2>
            <p className="text-gold-100/75 font-handwriting text-2xl mt-8">
              May 9th, 2026
            </p>
            <div className="mt-12">
              <img
                src="images/ending/HBD.jpg"
                alt="Happy birthday message"
                className="w-full max-w-3xl mx-auto h-auto object-contain rounded-2xl border border-gold-500/20"
                loading="lazy"
              />
            </div>
            <div className="mt-12">
              <img
                src="images/ending/initial-pendants.png"
                alt="Initial pendant necklaces — T and A"
                className="w-full max-w-3xl mx-auto h-auto object-contain rounded-2xl border border-gold-500/20"
                loading="lazy"
              />
            </div>
            <div className="mt-20 flex justify-center">
              <div className="p-1 rounded-full border border-gold-500/30">
                <div className="w-1 h-1 bg-gold-500 rounded-full animate-ping" />
              </div>
            </div>
          </motion.div>
        </div>
        
        {/* Decorative elements */}
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ 
              opacity: 0, 
              x: Math.random() * 100 - 50 + "%",
              y: Math.random() * 100 + "%" 
            }}
            animate={{ 
              opacity: [0, 0.5, 0],
              y: ["0%", "-100%"]
            }}
            transition={{ 
              duration: Math.random() * 5 + 5, 
              repeat: Infinity,
              delay: Math.random() * 5
            }}
            className="absolute w-px h-px bg-gold-400"
          />
        ))}
      </Section>

      <footer className="py-20 text-center text-gold-100/55 text-xs tracking-widest uppercase font-serif">
        <p className="mb-2">Dedicated to a lifelong friend</p>
        <p>© 2026 Tribute Journey</p>
        <p className="mt-4">BGM: Happy Birthday To You (MB02)</p>
      </footer>

      <AudioPlayer />

      {/* Floating progress indicator */}
      <motion.div 
        className="fixed left-0 top-0 w-1 h-full bg-gold-600 origin-top z-50"
        style={{ scaleY: scrollYProgress }}
      />
    </main>
  );
}

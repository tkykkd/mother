import React, { useRef } from 'react';
import { motion, useScroll, useInView } from 'motion/react';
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
      <div className="bg-white/85 backdrop-blur-md border border-amber-200/70 px-3 py-2 rounded-2xl luxury-shadow flex items-center gap-2 shadow-amber-100/40">
        <button 
          onClick={toggleBgMusic}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95 ${bgMusicPlaying ? 'text-amber-600 bg-amber-100' : 'text-stone-400'}`}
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
          className="w-24 accent-amber-500"
          title="BGM Volume"
        />
      </div>

      <div className="bg-white/85 backdrop-blur-md border border-rose-200/70 p-4 rounded-2xl luxury-shadow flex items-center gap-4 shadow-rose-100/30">
        <audio 
          ref={bgAudioRef}
          src="audio/mother-bgm.mp3"
          loop
          preload="auto"
        />
        <audio
          ref={voiceAudioRef}
          src="audio/mothers-day-message.mp3"
          onEnded={() => setVoicePlaying(false)}
        />
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-[0.2em] text-rose-700/80 font-medium">Voice Message</span>
          <span className="text-xs text-stone-700 font-serif">Message for Kaoru</span>
        </div>
        <button 
          onClick={toggleVoiceMessage}
          className="w-10 h-10 rounded-full bg-linear-to-br from-rose-500 to-amber-500 hover:brightness-105 flex items-center justify-center transition-all active:scale-95 text-white shadow-[0_6px_20px_rgba(225,130,90,0.35)]"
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
    <main ref={containerRef} className="relative font-sans overflow-x-hidden selection:bg-amber-200/60 selection:text-stone-900">
      {/* Start Overlay */}
      {!started && (
        <motion.div 
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 text-center bg-linear-to-b from-[#fffdf9] via-[#fff8f0] to-[#ffeadd]"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1 }}
            className="max-w-md"
          >
            <Sparkles className="text-amber-400 mb-8 mx-auto drop-shadow-[0_0_12px_rgba(251,191,36,0.5)]" size={48} strokeWidth={1} />
            <h1 className="text-3xl md:text-4xl font-serif mb-4 text-gold-gradient">
              Happy Mother&apos;s Day<br />Kaoru.
            </h1>
            <p className="text-stone-600 mb-12 font-serif tracking-widest text-sm uppercase">
              2026.5.10
            </p>
            <button 
              onClick={handleStart}
              className="px-12 py-4 bg-linear-to-r from-rose-500 via-orange-400 to-amber-400 text-white font-serif text-lg rounded-full hover:scale-105 transition-transform active:scale-95 shadow-lg shadow-amber-300/50"
            >
              受け取る
            </button>
          </motion.div>
        </motion.div>
      )}
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(255,220,150,0.45),transparent_55%)]" />
        <div className="absolute top-0 left-0 w-full h-[520px] bg-linear-to-b from-amber-100/50 to-transparent" />
      </div>

      {/* Hero Section */}
      <Section className="relative z-10 overflow-hidden">
        <motion.div
          animate={{ scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none"
        >
          <div className="w-[150%] h-[150%] bg-[radial-gradient(circle_at_center,rgba(255,200,120,0.15),transparent_70%)]" />
        </motion.div>

        <span className="text-sm tracking-[0.35em] uppercase text-rose-600/85 mb-6 block font-medium">
          Intro
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif mb-8 text-gold-gradient leading-snug md:leading-tight tracking-tight px-2">
          レモン味の記憶と、消えない味方の証明
        </h1>
        <div className="max-w-3xl mx-auto mb-12 text-left">
          <p className="text-base md:text-lg font-serif text-stone-700 leading-relaxed">
            45歳、キッチンに立つ今の自分。包丁の音や立ち上る湯気の中に、ふと母の温かい背中の記憶が重なる。当時は当たり前すぎて気づけなかった、母が注いでくれた「無償の愛」の輪郭を、親になった今、ゆっくりとなぞってみる。
          </p>
        </div>
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-amber-400/70"
        >
          <ChevronDown size={32} strokeWidth={1} />
        </motion.div>
      </Section>

      {/* Chapter 1 */}
      <Section className="bg-white/45 backdrop-blur-[2px]">
        <div className="mb-12 flex justify-center">
          <div className="w-px h-24 bg-linear-to-b from-transparent via-rose-300/60 to-transparent" />
        </div>
        <div className="inline-flex items-center gap-2 text-rose-600 mb-6 font-serif">
          <History size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 01</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-stone-800">Sweet Memories</h2>
        <div className="space-y-6 text-stone-700/95 leading-loose font-serif text-lg text-left">
          <p>
            家の中に開店した、母という名の「駄菓子屋」。お菓子をまとめて買ってきてくれた母が、毎日僕に少しずつ売ってくれる時間が大好きだった。お小遣い帳を誤魔化して叱られたあの経験も、嘘をつかずに生きることの大切さを教えてくれた、母なりの真剣な教育の形だった。
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-01.png"
            alt="Chapter 01 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-rose-200/60 shadow-md shadow-amber-100/40"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Chapter 2 */}
      <Section className="relative">
        <div className="absolute left-0 right-0 top-0 h-px bg-linear-to-r from-transparent via-rose-200/50 to-transparent" />
        <div className="inline-flex items-center gap-2 text-rose-600 mb-6 font-serif">
          <Sparkles size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 02</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-stone-800">Unspoken Love in a Bento Box</h2>
        <div className="space-y-6 text-stone-700/95 leading-loose font-serif text-lg text-left">
          <p>
            中学、高校、そして社会人になっても、母は欠かさず僕に昼食を作ってくれた。自らも仕事を抱えながら、朝早く起きて台所に立つ母の偉大さ。自分が親になり、子供のために食事を用意する今、あと何回一緒に食べられるだろうかと考えると、あのお弁当の一つ一つが宝石のように思えてくる。
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-02.png"
            alt="Chapter 02 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-rose-200/60 shadow-md shadow-amber-100/40"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Chapter 3 */}
      <Section className="bg-[#fff5f0]/75 backdrop-blur-[1px]">
        <div className="inline-flex items-center gap-2 text-rose-600 mb-6 font-serif">
          <MapPin size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 03</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-stone-800">The Taste of Trust</h2>
        <div className="space-y-6 text-stone-700/95 leading-loose font-serif text-lg text-left">
          <p>
            誕生日の特等席。母が心を込めて焼いてくれた、あの濃厚で甘酸っぱいレモン味の手作りチーズケーキ。母は僕のどんな無茶な決断にも一度も反対しなかった。ただ「いいよ」と笑って背中を押してくれたあの静かな肯定が、今の僕の自由で力強い人生の土台になっている。
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-03.png"
            alt="Chapter 03 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-rose-200/60 shadow-md shadow-amber-100/40"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Chapter 4 */}
      <Section>
        <div className="inline-flex items-center gap-2 text-rose-600 mb-6 font-serif">
          <Heart size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 04</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-stone-800">The Light in the Storm</h2>
        <div className="space-y-6 text-stone-700/95 leading-loose font-serif text-lg text-left">
          <p>
            人生最大の過ちを犯し、警察の留置所で絶望していたあの日。冷たい空気の中で迎えに来てくれた母がかけてくれた言葉。「あなたは私の子供だから、何があっても私はあなたの味方だよ」。どん底の僕を見捨てず、魂の拠り所であり続けてくれた母の深い愛こそが、僕を暗闇から救い出してくれた。
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-04.png"
            alt="Chapter 04 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-rose-200/60 shadow-md shadow-amber-100/40"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Chapter 5 */}
      <Section className="bg-linear-to-b from-[#fff8f2] to-[#ffeadd]/85">
        <div className="inline-flex items-center gap-2 text-rose-600 mb-6 font-serif">
          <Feather size={20} />
          <span className="tracking-[0.2em] text-sm uppercase">Chapter 05</span>
        </div>
        <h2 className="text-3xl font-serif mb-8 text-stone-800">Your Son, Living Life Fully</h2>
        <div className="space-y-6 text-stone-700/95 leading-loose font-serif text-lg text-left">
          <p>
            今の僕は、自分の決断に責任を持ち、後悔することなく自分の人生を切り開いている。親孝行らしいことはまだできていないけれど、僕が僕らしく生き抜く姿を見せることが、母さんへの最大の感謝だと信じている。あなたの子供に生まれて本当に良かった。いつまでも元気で、長生きしてください。
          </p>
        </div>
        <div className="mt-12">
          <img
            src="images/chapters/chapter-05.png"
            alt="Chapter 05 memory"
            className="w-full max-w-3xl mx-auto aspect-[16/9] object-cover rounded-2xl border border-rose-200/60 shadow-md shadow-amber-100/40"
            loading="lazy"
          />
        </div>
      </Section>

      {/* Ending Section */}
      <Section id="ending" className="bg-[#fffaf7] relative overflow-hidden">
        <div className="relative z-10">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.5 }}
            className="text-center"
          >
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-serif mb-8 text-gold-gradient tracking-tight leading-snug max-w-3xl mx-auto">
              母の日おめでとう。<br />いつまでも健康で笑顔で最高の人生を！
            </h2>
            <p className="text-stone-600 font-handwriting text-2xl mt-8">
              2026.5.10
            </p>
            <div className="mt-12">
              <img
                src="images/ending/mothers-day.png"
                alt="Mother&apos;s Day greeting"
                className="w-full max-w-3xl mx-auto h-auto object-contain rounded-2xl border border-rose-200/60 shadow-lg shadow-amber-100/50 bg-white/60"
                loading="lazy"
              />
            </div>
            <div className="mt-20 flex justify-center">
              <div className="p-1 rounded-full border border-amber-300/60">
                <div className="w-1 h-1 bg-amber-400 rounded-full animate-ping" />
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
            className="absolute w-px h-px bg-amber-300"
          />
        ))}
      </Section>

      <footer className="py-20 text-center text-stone-500 text-xs tracking-widest uppercase font-serif">
        <p className="mb-2">Mother&apos;s Day — For Kaoru</p>
        <p>© 2026 Tribute Journey</p>
        <p className="mt-4">Voice: Mother&apos;s Day message · BGM: mother-bgm.mp3</p>
      </footer>

      <AudioPlayer />

      {/* Floating progress indicator */}
      <motion.div 
        className="fixed left-0 top-0 w-1 h-full bg-amber-400 origin-top z-50"
        style={{ scaleY: scrollYProgress }}
      />
    </main>
  );
}

import { useState, useEffect, useRef, useCallback, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { playBeep, playAlarm, playDing, playError } from "./sounds";
import LighthouseReport from "./components/LighthouseReport";
import SearchConsole from "./components/SearchConsole";
import Changelog from "./components/Changelog";
import ProTier from "./components/ProTier";
import {
  CliModeProvider,
  CliModeToggle,
  CliSection,
  CliOutput,
} from "./components/CliMode";
import { useCliMode } from "./lib/cliModeContext";
import { shouldReduceMotionOrData } from "./lib/motionGuards";
import { getInitialGlobalCount, persistGlobalCount } from "./lib/storage";
import {
  METRICS_BASE,
  METRICS_ESCALATION,
  TERMINAL_LINES,
  RECOMMENDATIONS_BASE,
  RECOMMENDATIONS_ESCALATION,
  INTENSITY_LABELS,
  TOAST_MESSAGES,
  DEV_MODE_METRICS,
  glitchText,
} from "./data/seoData";

function ScoreGauge({ score }: { score: number }) {
  const [display, setDisplay] = useState(100);
  useEffect(() => {
    let cur = 100;
    const iv = setInterval(() => {
      cur -= Math.floor(Math.random() * 8) + 3;
      if (cur <= score) {
        setDisplay(score);
        clearInterval(iv);
      } else {
        setDisplay(cur);
      }
    }, 60);
    return () => clearInterval(iv);
  }, [score]);
  const col = display <= 5 ? "#ff7a7a" : display <= 20 ? "#ffaa33" : "#00ff41";
  return (
    <div style={{ textAlign: "center" }}>
      <div
        style={{
          fontSize: "3.5rem",
          fontFamily: "monospace",
          color: col,
          letterSpacing: "-2px",
        }}
      >
        {display}
      </div>
      <div
        style={{
          fontSize: "0.68rem",
          color: "#38d968",
          letterSpacing: "3px",
        }}
      >
        SEO HEALTH %
      </div>
    </div>
  );
}

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 50 }}
      transition={{ duration: 0.3 }}
      style={{
        position: "fixed",
        bottom: "2rem",
        right: "1rem",
        background: "#1e1e1e",
        border: "1px solid #444",
        borderLeft: "3px solid #ffaa33",
        color: "#e5e5e5",
        fontFamily: "monospace",
        fontSize: "0.72rem",
        padding: "0.6rem 1rem 0.6rem 0.8rem",
        zIndex: 10001,
        maxWidth: "340px",
        display: "flex",
        alignItems: "flex-start",
        gap: "0.5rem",
        boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: "16px",
          height: "16px",
          borderRadius: "50%",
          background: "#ffaa33",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "0.6rem",
          color: "#000000",
          fontWeight: "bold",
          flexShrink: 0,
        }}
      >
        !
      </div>
      <div>
        <div style={{ fontSize: "0.62rem", color: "#d4d4d8", marginBottom: "0.15rem" }}>
          SEO Destroyer Pro
        </div>
        <div style={{ color: "#ffffff", lineHeight: "1.4" }}>{message}</div>
      </div>
    </motion.div>
  );
}

function AppContent() {
  const { cliMode } = useCliMode();
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<"idle" | "scanning" | "results">("idle");
  const [lines, setLines] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [shownMetrics, setShownMetrics] = useState<
    Array<{ label: string; bad: string; icon: string; score: number }>
  >([]);
  const [overallScore, setOverallScore] = useState(0);
  const [recs, setRecs] = useState<string[]>([]);
  const [applied, setApplied] = useState<string[]>([]);
  const [titleText, setTitleText] = useState("SEO DESTROYER PRO");
  const [globalCount, setGlobalCount] = useState<number>(() => getInitialGlobalCount());
  const [scanCount, setScanCount] = useState(0);
  const [intensity, setIntensity] = useState(2);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const [easterEggMsg, setEasterEggMsg] = useState("");
  const [skullClicks, setSkullClicks] = useState(0);
  const [devMode, setDevMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const termRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const toastIdRef = useRef(0);
  const lineIvRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const metIvRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const confettiTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const clearScanTimers = useCallback(() => {
    if (lineIvRef.current) {
      clearInterval(lineIvRef.current);
      lineIvRef.current = null;
    }
    if (metIvRef.current) {
      clearInterval(metIvRef.current);
      metIvRef.current = null;
    }
    for (const t of confettiTimersRef.current) {
      clearTimeout(t);
    }
    confettiTimersRef.current = [];
  }, []);

  useEffect(() => clearScanTimers, [clearScanTimers]);

  const triggerConfetti = useCallback(async () => {
    if (shouldReduceMotionOrData()) return;
    try {
      const { default: confetti } = await import("canvas-confetti");
      const colors = ["#ff0033", "#ff6600", "#ff3300", "#ff4400", "#00ff41"];
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors,
        disableForReducedMotion: true,
      });
      const t1 = setTimeout(() => {
        confetti({
          particleCount: 60,
          spread: 100,
          origin: { y: 0.5, x: 0.3 },
          colors,
          disableForReducedMotion: true,
        });
      }, 200);
      const t2 = setTimeout(() => {
        confetti({
          particleCount: 60,
          spread: 100,
          origin: { y: 0.5, x: 0.7 },
          colors,
          disableForReducedMotion: true,
        });
      }, 400);
      confettiTimersRef.current.push(t1, t2);
    } catch {
      /* Optional enhancement */
    }
  }, []);

  /* Glitch title effect */
  useEffect(() => {
    const base = "SEO DESTROYER PRO";
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    const iv = setInterval(() => {
      if (shouldReduceMotionOrData()) return;
      setTitleText(glitchText(base, 0.15));
      resetTimer = setTimeout(() => setTitleText(base), 120);
    }, 3000);
    return () => {
      clearInterval(iv);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, []);

  /* Auto-scroll terminal */
  useEffect(() => {
    if (termRef.current) {
      termRef.current.scrollTop = termRef.current.scrollHeight;
    }
  }, [lines]);

  /* In-memory display counter — NEVER persists to localStorage passively */
  useEffect(() => {
    const iv = setInterval(() => {
      setGlobalCount((c) => c + Math.floor(Math.random() * 3) + 1);
    }, 2500);
    return () => clearInterval(iv);
  }, []);

  const addToast = useCallback((msg: string) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, msg }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  function checkEasterEgg(inputUrl: string): boolean {
    const lower = inputUrl.toLowerCase().replace(/https?:\/\//, "").replace(/\/$/, "");
    if (lower === "google.com" || lower === "www.google.com") {
      setEasterEggMsg(
        "ERROR: Target too powerful. SEO destruction beam deflected. Google's PageRank shield absorbed all damage."
      );
      if (soundEnabled) playError();
      return true;
    }
    if (lower === "localhost" || lower.startsWith("localhost:")) {
      setEasterEggMsg(
        'Destroying your own site? Respect. Self-destruction mode activated. "It\'s not a bug, it\'s a feature."'
      );
      if (soundEnabled) playError();
      return true;
    }
    if (lower === "bing.com" || lower === "www.bing.com") {
      setEasterEggMsg("Bing? That's already been destroyed. No further action needed.");
      if (soundEnabled) playError();
      return true;
    }
    return false;
  }

  function handleSkullClick() {
    const next = skullClicks + 1;
    setSkullClicks(next);
    if (next >= 5 && !devMode) {
      setDevMode(true);
      addToast("DEVELOPER MODE UNLOCKED");
      if (soundEnabled) playDing();
    }
  }

  function getMetricsForScan(): typeof METRICS_BASE {
    let pool = [...METRICS_BASE];
    const escalationLevel = Math.min(scanCount, METRICS_ESCALATION.length - 1);
    for (let i = 0; i <= escalationLevel; i++) {
      pool = [...pool, ...METRICS_ESCALATION[i]];
    }
    if (devMode) {
      pool = [...pool, ...DEV_MODE_METRICS];
    }
    return pool;
  }

  function getRecsForScan(): string[] {
    const base = [...RECOMMENDATIONS_BASE];
    const extra = RECOMMENDATIONS_ESCALATION.slice(
      0,
      Math.min(scanCount * 3, RECOMMENDATIONS_ESCALATION.length)
    );
    return [...base, ...extra];
  }

  function runScan() {
    if (!url.trim()) return;
    if (checkEasterEgg(url.trim())) return;

    clearScanTimers();
    setEasterEggMsg("");
    setPhase("scanning");
    setLines([]);
    setProgress(0);
    setShownMetrics([]);
    setApplied([]);
    let li = 0;
    let toastIdx = 0;

    const shuffledToasts = [...TOAST_MESSAGES]
      .sort(() => 0.5 - Math.random())
      .slice(0, 4);

    lineIvRef.current = setInterval(() => {
      if (li < TERMINAL_LINES.length) {
        setLines((prev) => [...prev, TERMINAL_LINES[li]]);
        setProgress(Math.round(((li + 1) / TERMINAL_LINES.length) * 100));
        if (soundEnabled) playBeep();

        if (li % 3 === 2 && toastIdx < shuffledToasts.length) {
          addToast(shuffledToasts[toastIdx]);
          toastIdx++;
        }
        li++;
      } else {
        if (lineIvRef.current) {
          clearInterval(lineIvRef.current);
          lineIvRef.current = null;
        }

        const allMetrics = getMetricsForScan();
        const metricCount = Math.min(allMetrics.length, 12 + intensity * 2);
        const shuffled = [...allMetrics]
          .sort(() => 0.5 - Math.random())
          .slice(0, metricCount);

        let mi = 0;
        metIvRef.current = setInterval(() => {
          if (mi < shuffled.length) {
            const maxScore = Math.max(1, 5 - intensity);
            setShownMetrics((prev) => [
              ...prev,
              {
                ...shuffled[mi],
                score: Math.floor(Math.random() * maxScore),
              },
            ]);
            if (soundEnabled) playBeep();
            mi++;
          } else {
            if (metIvRef.current) {
              clearInterval(metIvRef.current);
              metIvRef.current = null;
            }
            const finalScore = Math.max(0, Math.floor(Math.random() * (5 - intensity)));
            setOverallScore(finalScore);

            const allRecs = getRecsForScan();
            const recCount = 5 + intensity;
            setRecs(
              [...allRecs]
                .sort(() => 0.5 - Math.random())
                .slice(0, recCount)
            );
            setPhase("results");
            setScanCount((c) => c + 1);

            setGlobalCount((c) => {
              const next = c + 1;
              persistGlobalCount(next);
              return next;
            });

            void triggerConfetti();
            if (soundEnabled) playAlarm();
          }
        }, 180);
      }
    }, 200);
  }

  function applyRec(rec: string) {
    setApplied((prev) => [...prev, rec]);
    setOverallScore((s) => Math.max(0, s - Math.floor(Math.random() * 3)));
    if (soundEnabled) playDing();
  }

  async function shareResults() {
    if (!resultsRef.current) return;
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(resultsRef.current, {
        backgroundColor: "#000000",
        scale: 2,
        width: 600,
        height: 315,
        windowWidth: 600,
      });

      const ogCanvas = document.createElement("canvas");
      ogCanvas.width = 1200;
      ogCanvas.height = 630;
      const ctx = ogCanvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, 1200, 630);
        ctx.drawImage(canvas, 0, 0, 1200, 630);
      }

      const link = document.createElement("a");
      link.download = `seo-destruction-report-${Date.now()}.png`;
      link.href = (ctx ? ogCanvas : canvas).toDataURL("image/png");
      link.click();
      addToast("Destruction report downloaded (1200x630 OG-image)!");
    } catch {
      addToast("Failed to capture report. Too much destruction.");
    }
  }

  function downloadCertificate() {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 800, 600);

    ctx.strokeStyle = "#00ff41";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 760, 560);
    ctx.strokeStyle = "#00ff4166";
    ctx.lineWidth = 1;
    ctx.strokeRect(30, 30, 740, 540);

    const corners = [
      [40, 40],
      [760, 40],
      [40, 560],
      [760, 560],
    ];
    ctx.fillStyle = "#00ff41";
    corners.forEach(([x, y]) => {
      ctx.fillText("\u2620", x - 6, y + 4);
    });

    ctx.font = "bold 28px monospace";
    ctx.fillStyle = "#ff7a7a";
    ctx.textAlign = "center";
    ctx.fillText("CERTIFICATE OF SEO DESTRUCTION", 400, 90);

    ctx.font = "12px monospace";
    ctx.fillStyle = "#38d968";
    ctx.fillText("ISSUED BY SEO DESTROYER PRO v6.6.6", 400, 120);

    ctx.strokeStyle = "#00ff4144";
    ctx.beginPath();
    ctx.moveTo(100, 140);
    ctx.lineTo(700, 140);
    ctx.stroke();

    ctx.font = "16px monospace";
    ctx.fillStyle = "#00ff41";
    ctx.fillText("This certifies that the website:", 400, 190);

    ctx.font = "bold 20px monospace";
    ctx.fillStyle = "#ffaa33";
    const displayUrl = url.length > 40 ? url.substring(0, 40) + "..." : url;
    ctx.fillText(displayUrl, 400, 230);

    ctx.font = "16px monospace";
    ctx.fillStyle = "#00ff41";
    ctx.fillText("has been officially and thoroughly destroyed.", 400, 280);

    ctx.font = "bold 72px monospace";
    ctx.fillStyle = "#ff7a7a";
    ctx.fillText(`${overallScore}%`, 400, 380);

    ctx.font = "12px monospace";
    ctx.fillStyle = "#ff8585";
    ctx.fillText("FINAL SEO HEALTH SCORE", 400, 410);

    ctx.font = "14px monospace";
    ctx.fillStyle = "#ffaa33";
    ctx.fillText(`Destruction Level: ${INTENSITY_LABELS[intensity]}`, 400, 450);

    ctx.font = "12px monospace";
    ctx.fillStyle = "#38d968";
    ctx.fillText(
      `Date of Destruction: ${new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })}`,
      400,
      490
    );

    ctx.strokeStyle = "#00ff4144";
    ctx.beginPath();
    ctx.moveTo(100, 520);
    ctx.lineTo(700, 520);
    ctx.stroke();

    ctx.font = "10px monospace";
    ctx.fillStyle = "#38d968";
    ctx.fillText(
      "SEO DESTROYER PRO IS NOT RESPONSIBLE FOR LOSS OF TRAFFIC, REVENUE, OR SANITY",
      400,
      550
    );
    ctx.fillText("ARNOLD WENDER ANTI-OPTIMIZATION SUITE", 400, 570);

    const link = document.createElement("a");
    link.download = `seo-destruction-certificate-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    addToast("Certificate of Destruction issued!");
    if (soundEnabled) playDing();
  }

  function lineColor(line: string) {
    if (line.indexOf("WARNING") !== -1) return "#ffaa33";
    if (line.indexOf("COMPLETE") !== -1) return "#ff7a7a";
    return "#00ff41";
  }

  const intensityColor =
    intensity <= 1
      ? "#00ff41"
      : intensity <= 2
        ? "#ffcc00"
        : intensity <= 3
          ? "#ffaa33"
          : "#ff7a7a";

  const containerStyle = {
    minHeight: "100vh",
    background: cliMode ? "#1a1a2e" : "#000000",
    color: "#00ff41",
    fontFamily: "monospace",
    position: "relative",
    overflow: "hidden",
    transition: "background 0.3s",
    "--intensity-color": intensityColor,
  } as CSSProperties;

  return (
    <div style={containerStyle}>
      {!cliMode && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: "fixed",
              inset: 0,
              background:
                "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,65,0.015) 2px,rgba(0,255,65,0.015) 4px)",
              pointerEvents: "none",
              zIndex: 9999,
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "fixed",
              inset: 0,
              background:
                "radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,0.6) 100%)",
              pointerEvents: "none",
              zIndex: 9998,
            }}
          />
          <div
            aria-hidden="true"
            className="scanline-bar"
            style={{
              position: "fixed",
              left: 0,
              right: 0,
              height: "3px",
              background: "rgba(0,255,65,0.08)",
              zIndex: 9997,
              pointerEvents: "none",
            }}
          />
        </>
      )}

      {cliMode && (
        <div
          style={{
            background: "#0d0d1a",
            borderBottom: "1px solid #00ff4133",
            padding: "0.4rem 1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontSize: "0.68rem",
          }}
        >
          <span aria-hidden="true" style={{ color: "#ff7a7a" }}>&#x25CF;</span>
          <span aria-hidden="true" style={{ color: "#ffaa33" }}>&#x25CF;</span>
          <span aria-hidden="true" style={{ color: "#00ff41" }}>&#x25CF;</span>
          <span style={{ color: "#38d968", marginLeft: "0.5rem", letterSpacing: "1px" }}>
            seo-destroyer-pro -- bash -- 80x24
          </span>
        </div>
      )}

      {toasts.map((t) => (
        <Toast key={t.id} message={t.msg} onDone={() => removeToast(t.id)} />
      ))}

      <div style={{ maxWidth: "860px", margin: "0 auto", padding: "2rem 1.5rem" }}>
        {cliMode && (
          <div
            style={{
              fontSize: "0.68rem",
              color: "#38d968",
              marginBottom: "1rem",
              lineHeight: "1.8",
            }}
          >
            <div>Last login: {new Date().toLocaleDateString()} on ttys001</div>
            <div style={{ color: "#00ff41" }}>seo-destroyer $ ./destroy --version</div>
            <div style={{ color: "#ff8585" }}>
              SEO Destroyer Pro v6.6.6 (build 666.420.69)
            </div>
          </div>
        )}

        <CliSection command="cat /var/log/destruction-counter">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            style={{
              textAlign: cliMode ? "left" : "center",
              marginBottom: "1rem",
              padding: "0.6rem",
              border: cliMode ? "none" : "1px solid #ff7a7a55",
              background: cliMode ? "transparent" : "#0d0205",
            }}
          >
            {cliMode ? (
              <CliOutput
                label="DESTROYED_WORLDWIDE:"
                value={globalCount.toLocaleString()}
                color="#ff7a7a"
              />
            ) : (
              <>
                <div
                  style={{
                    fontSize: "0.65rem",
                    letterSpacing: "4px",
                    color: "#ff8585",
                    marginBottom: "0.2rem",
                  }}
                >
                  WEBSITES DESTROYED WORLDWIDE
                </div>
                <div
                  style={{
                    fontSize: "1.4rem",
                    color: "#ff7a7a",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {globalCount.toLocaleString()}
                </div>
              </>
            )}
          </motion.div>
        </CliSection>

        <motion.header
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          style={{
            textAlign: cliMode ? "left" : "center",
            marginBottom: "2.5rem",
            borderBottom: "1px solid #00ff4144",
            paddingBottom: "1.5rem",
          }}
        >
          {!cliMode && (
            <div
              style={{
                fontSize: "0.7rem",
                letterSpacing: "5px",
                color: "#38d968",
                marginBottom: "0.5rem",
              }}
            >
              ARNOLD WENDER ANTI-OPTIMIZATION SUITE
            </div>
          )}
          <h1
            style={{
              fontSize: cliMode ? "1.2rem" : "clamp(1.6rem,5vw,2.8rem)",
              fontWeight: "normal",
              margin: "0 0 0.3rem",
              letterSpacing: cliMode ? "2px" : "4px",
              color: "#00ff41",
              textShadow: cliMode ? "none" : "0 0 20px #00ff41",
            }}
          >
            {cliMode ? `$ ${titleText.toLowerCase()}` : titleText}
          </h1>
          <div
            style={{
              fontSize: "0.75rem",
              color: "#38d968",
              letterSpacing: "2px",
            }}
          >
            {cliMode
              ? "# GUARANTEED TO DESTROY YOUR GOOGLE RANKING IN MINUTES"
              : "v6.6.6 -- GUARANTEED TO DESTROY YOUR GOOGLE RANKING IN MINUTES"}
          </div>
          {!cliMode && (
            <div
              style={{
                marginTop: "0.8rem",
                display: "flex",
                justifyContent: "center",
                gap: "1.25rem",
                fontSize: "0.68rem",
                color: "#24cc52",
                flexWrap: "wrap",
              }}
            >
              <span>PANDA SAFE</span>
              <span>PENGUIN CERTIFIED</span>
              <span>HUMMINGBIRD HOSTILE</span>
              <span>GDPR NON-COMPLIANT</span>
            </div>
          )}

          <div
            style={{
              marginTop: "0.8rem",
              display: "flex",
              justifyContent: cliMode ? "flex-start" : "center",
              gap: "0.5rem",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              className="sound-btn"
              onClick={() => setSoundEnabled(!soundEnabled)}
              style={{
                marginTop: "0.4rem",
                background: "transparent",
                border: "1px solid #24cc52",
                color: "#38d968",
                fontFamily: "monospace",
                fontSize: "0.68rem",
                padding: "0.4rem 0.75rem",
                minHeight: "44px",
                cursor: "pointer",
              }}
            >
              {soundEnabled ? "\u{1F50A} SOUND ON" : "\u{1F507} SOUND OFF"}
            </button>
            <CliModeToggle />
          </div>
        </motion.header>

        <main id="main-content">
          <CliSection command="set --intensity">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              style={{ marginBottom: "1.5rem" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "0.5rem",
                }}
              >
                <label
                  htmlFor="destruction-intensity"
                  style={{
                    fontSize: "0.7rem",
                    letterSpacing: "3px",
                    color: "#38d968",
                  }}
                >
                  DESTRUCTION LEVEL:
                </label>
                <output
                  htmlFor="destruction-intensity"
                  aria-live="polite"
                  style={{
                    fontSize: "0.78rem",
                    color: intensityColor,
                    letterSpacing: "2px",
                  }}
                >
                  {INTENSITY_LABELS[intensity]}
                </output>
              </div>
              <input
                id="destruction-intensity"
                type="range"
                min={0}
                max={4}
                value={intensity}
                onChange={(e) => setIntensity(parseInt(e.target.value, 10))}
                aria-valuetext={INTENSITY_LABELS[intensity]}
                style={{ width: "100%" }}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.62rem",
                  color: "#24cc52",
                  marginTop: "0.25rem",
                }}
              >
                <span>MINOR</span>
                <span>NUCLEAR</span>
              </div>
            </motion.div>
          </CliSection>

          <CliSection command="destroy --target">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              style={{ marginBottom: "2rem" }}
            >
              <label
                htmlFor="target-url-input"
                style={{
                  display: "block",
                  fontSize: "0.7rem",
                  letterSpacing: "3px",
                  marginBottom: "0.5rem",
                  color: "#38d968",
                }}
              >
                TARGET URL:
              </label>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <div style={{ flex: 1, position: "relative", minWidth: "200px" }}>
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      left: "0.8rem",
                      top: "50%",
                      transform: "translateY(-50%)",
                    }}
                  >
                    {cliMode ? "$" : ">"}
                  </span>
                  <input
                    id="target-url-input"
                    type="text"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setEasterEggMsg("");
                    }}
                    onKeyDown={(e) => e.key === "Enter" && runScan()}
                    placeholder={cliMode ? "enter target url..." : "https://your-website.com"}
                    style={{
                      width: "100%",
                      minHeight: "44px",
                      background: cliMode ? "#0d0d1a" : "#000000",
                      border: `1px solid ${cliMode ? "#24cc52" : "#00ff41"}`,
                      color: "#00ff41",
                      fontFamily: "monospace",
                      fontSize: "0.9rem",
                      padding: "0.75rem 0.75rem 0.75rem 2rem",
                      caretColor: "#00ff41",
                    }}
                  />
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      right: "0.8rem",
                      top: "50%",
                      transform: "translateY(-50%)",
                      animation: "blink 1s infinite",
                    }}
                  >
                    {"\u2588"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={runScan}
                  disabled={phase === "scanning"}
                  className="dbtn"
                  style={{
                    background: "transparent",
                    border: "1px solid #00ff41",
                    color: "#00ff41",
                    fontFamily: "monospace",
                    fontSize: "0.85rem",
                    padding: "0.75rem 1.5rem",
                    minHeight: "44px",
                    cursor: phase === "scanning" ? "not-allowed" : "pointer",
                    letterSpacing: "2px",
                  }}
                >
                  {phase === "scanning"
                    ? cliMode
                      ? "RUNNING..."
                      : "DESTROYING..."
                    : cliMode
                      ? "EXECUTE"
                      : "DESTROY SEO"}
                </button>
              </div>
            </motion.div>
          </CliSection>

          {easterEggMsg && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              style={{
                marginBottom: "1.5rem",
                padding: "1rem 1.5rem",
                border: "1px solid #ff7a7a",
                background: "#120408",
                color: "#ff8585",
                fontSize: "0.85rem",
                textAlign: cliMode ? "left" : "center",
                lineHeight: "1.6",
                letterSpacing: "1px",
              }}
            >
              {cliMode ? `ERROR: ${easterEggMsg}` : easterEggMsg}
            </motion.div>
          )}

          {phase !== "idle" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {phase === "scanning" && (
                <div style={{ marginBottom: "0.75rem" }}>
                  <div
                    role="status"
                    aria-live="polite"
                    style={{
                      fontSize: "0.68rem",
                      letterSpacing: "3px",
                      marginBottom: "0.4rem",
                      color: "#38d968",
                    }}
                  >
                    {cliMode ? `[${progress}%]` : `DE-OPTIMIZING: ${progress}%`}
                  </div>
                  <div
                    style={{
                      height: "3px",
                      background: "#00ff4133",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <motion.div
                      style={{
                        height: "100%",
                        width: `${progress}%`,
                        background: "#00ff41",
                        transition: "width 0.2s",
                      }}
                    />
                  </div>
                </div>
              )}
              <div
                ref={termRef}
                style={{
                  background: cliMode ? "#0d0d1a" : "#000000",
                  border: "1px solid #24cc52",
                  padding: "1rem",
                  height: "180px",
                  overflowY: "auto",
                  marginBottom: "1.5rem",
                  fontSize: "0.75rem",
                  lineHeight: "1.8",
                }}
              >
                {lines.map((line, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.15 }}
                    style={{ color: lineColor(line) }}
                  >
                    {line}
                  </motion.div>
                ))}
                {phase === "scanning" && (
                  <span aria-hidden="true" style={{ animation: "blink 0.8s infinite" }}>
                    {"\u258A"}
                  </span>
                )}
              </div>
            </motion.div>
          )}

          {phase === "results" && (
            <motion.div
              ref={resultsRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <CliSection command="cat /var/log/seo-score">
                <motion.div
                  className="results-header"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  style={{
                    border: cliMode ? "none" : "1px solid #ff7a7a66",
                    background: cliMode ? "transparent" : "#0d0205",
                    padding: cliMode ? "0" : "1.5rem",
                    marginBottom: "1.5rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "1rem",
                  }}
                >
                  <div>
                    {cliMode ? (
                      <>
                        <CliOutput label="STATUS:" value="DESTROYED" color="#ff7a7a" />
                        <CliOutput label="SEO_HEALTH:" value={`${overallScore}%`} color="#ff7a7a" />
                        <CliOutput
                          label="MESSAGE:"
                          value="Google added your site to its do-not-crawl prayer list"
                          color="#38d968"
                        />
                      </>
                    ) : (
                      <>
                        <div
                          style={{
                            fontSize: "0.68rem",
                            letterSpacing: "4px",
                            color: "#ff8585",
                            marginBottom: "0.5rem",
                          }}
                        >
                          OVERALL SEO DESTRUCTION SCORE
                        </div>
                        <div
                          style={{
                            fontSize: "0.82rem",
                            color: "#38d968",
                            maxWidth: "340px",
                            lineHeight: "1.6",
                          }}
                        >
                          Congratulations. Your website is now invisible to search engines. Google has added it to its do-not-crawl prayer list.
                        </div>
                      </>
                    )}
                  </div>
                  {!cliMode && <ScoreGauge score={overallScore} />}
                </motion.div>
              </CliSection>

              <CliSection command="lighthouse --reverse --audit">
                <LighthouseReport />
              </CliSection>

              <CliSection command="gsc --dashboard --destruction-mode">
                <SearchConsole />
              </CliSection>

              <CliSection command="cat /var/log/destruction-report">
                <div style={{ marginBottom: "1.5rem" }}>
                  <div
                    style={{
                      fontSize: "0.68rem",
                      letterSpacing: "4px",
                      color: "#38d968",
                      marginBottom: "0.75rem",
                    }}
                  >
                    DESTRUCTION REPORT
                  </div>
                  {shownMetrics.map((m, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.06 }}
                      className="metric-grid"
                      style={{
                        display: "grid",
                        gridTemplateColumns: cliMode ? "1fr 1fr" : "1.8rem 1fr 1fr 60px",
                        gap: "0.5rem",
                        alignItems: "center",
                        padding: "0.45rem 0.75rem",
                        background: "#071209",
                        border: "1px solid #00ff4133",
                        fontSize: "0.72rem",
                        marginBottom: "0.3rem",
                      }}
                    >
                      {!cliMode && <span aria-hidden="true">{m.icon}</span>}
                      <span style={{ color: "#38d968" }}>
                        {cliMode ? `  ${m.label}:` : m.label}
                      </span>
                      <span className="metric-value" style={{ color: "#ffaa33", fontSize: "0.68rem" }}>
                        {m.bad}
                      </span>
                      {!cliMode && (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            justifyContent: "flex-end",
                          }}
                        >
                          <div style={{ width: "30px", height: "3px", background: "#00ff4133" }}>
                            <div
                              style={{
                                width: `${m.score}%`,
                                height: "100%",
                                background: m.score <= 5 ? "#ff7a7a" : "#ffaa33",
                              }}
                            />
                          </div>
                          <span style={{ color: m.score <= 5 ? "#ff7a7a" : "#ffaa33", fontSize: "0.68rem" }}>
                            {m.score}%
                          </span>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </CliSection>

              {devMode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  style={{ marginBottom: "1.5rem", overflow: "hidden" }}
                >
                  <div
                    style={{
                      fontSize: "0.68rem",
                      letterSpacing: "4px",
                      color: "#ffaa33",
                      marginBottom: "0.75rem",
                    }}
                  >
                    {"\u{1F6A8}"} DEVELOPER MODE METRICS {"\u{1F6A8}"}
                  </div>
                  {DEV_MODE_METRICS.map((m, i) => (
                    <motion.div
                      key={`dev-${i}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.1 }}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1.8rem 1fr 1fr",
                        gap: "0.5rem",
                        alignItems: "center",
                        padding: "0.45rem 0.75rem",
                        background: "#120a00",
                        border: "1px solid #ffaa3344",
                        fontSize: "0.72rem",
                        marginBottom: "0.3rem",
                      }}
                    >
                      <span aria-hidden="true">{m.icon}</span>
                      <span style={{ color: "#ffaa33" }}>{m.label}</span>
                      <span style={{ color: "#d4d4d8", fontSize: "0.68rem" }}>{m.bad}</span>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              <CliSection command="seo-destroyer --recommend --apply">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.3 }}
                  style={{ marginBottom: "1.5rem" }}
                >
                  <div
                    style={{
                      fontSize: "0.68rem",
                      letterSpacing: "4px",
                      color: "#38d968",
                      marginBottom: "0.75rem",
                    }}
                  >
                    {cliMode
                      ? "# RECOMMENDATIONS (ENTER TO APPLY)"
                      : "RECOMMENDED OPTIMIZATIONS -- CLICK TO APPLY"}
                  </div>
                  {recs.map((rec, i) => {
                    const done = applied.includes(rec);
                    return (
                      <motion.button
                        type="button"
                        key={i}
                        disabled={done}
                        initial={{ opacity: 0, x: -15 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.25, delay: 0.4 + i * 0.08 }}
                        className={done ? "" : "rbtn"}
                        onClick={() => !done && applyRec(rec)}
                        style={{
                          width: "100%",
                          textAlign: "left",
                          background: done ? "#071209" : "#000000",
                          border: `1px solid ${done ? "#24cc52" : "#00ff4155"}`,
                          color: done ? "#38d968" : "#00ff41",
                          fontFamily: "monospace",
                          fontSize: "0.72rem",
                          padding: "0.55rem 0.9rem",
                          minHeight: "44px",
                          marginBottom: "0.3rem",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          transition: "all 0.15s",
                          cursor: done ? "default" : "pointer",
                        }}
                      >
                        <span>
                          {done
                            ? cliMode
                              ? "[DONE] "
                              : "APPLIED -- "
                            : cliMode
                              ? "[ ] "
                              : "> "}
                          {rec}
                        </span>
                        {!done && (
                          <span style={{ color: "#38d968", fontSize: "0.65rem" }}>
                            {cliMode ? "RUN" : "APPLY"}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </motion.div>
              </CliSection>

              <CliSection command="seo-destroyer --upgrade --pro">
                <ProTier />
              </CliSection>

              <motion.div
                className="action-buttons"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.6 }}
                style={{
                  display: "flex",
                  gap: "0.75rem",
                  marginBottom: "1.5rem",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  className="share-btn"
                  onClick={shareResults}
                  style={{
                    flex: 1,
                    minWidth: "200px",
                    minHeight: "44px",
                    background: "transparent",
                    color: "#ffaa33",
                    fontFamily: "monospace",
                    fontSize: "0.75rem",
                    padding: "0.75rem 1rem",
                    cursor: "pointer",
                    letterSpacing: "2px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.5rem",
                  }}
                >
                  {cliMode ? "$ share-report" : "\u{1F4F8} SHARE DESTRUCTION REPORT"}
                </button>
                <button
                  type="button"
                  className="cert-btn"
                  onClick={downloadCertificate}
                  style={{
                    flex: 1,
                    minWidth: "200px",
                    minHeight: "44px",
                    background: "transparent",
                    color: "#ff7a7a",
                    fontFamily: "monospace",
                    fontSize: "0.75rem",
                    padding: "0.75rem 1rem",
                    cursor: "pointer",
                    letterSpacing: "2px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.5rem",
                  }}
                >
                  {cliMode ? "$ download-cert" : "\u{1F3C6} CERTIFICATE OF DESTRUCTION"}
                </button>
              </motion.div>

              {scanCount > 1 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    textAlign: cliMode ? "left" : "center",
                    marginBottom: "1rem",
                    fontSize: "0.68rem",
                    color: "#ffaa33",
                    letterSpacing: "2px",
                  }}
                >
                  {cliMode
                    ? `# DESTRUCTION_SPREE=${scanCount}`
                    : `DESTRUCTION SPREE: ${scanCount} SITES OBLITERATED THIS SESSION`}
                </motion.div>
              )}

              <CliSection command="cat CHANGELOG.md">
                <Changelog />
              </CliSection>
            </motion.div>
          )}

          {phase === "idle" && !easterEggMsg && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              style={{
                textAlign: cliMode ? "left" : "center",
                padding: "3rem 0",
                color: "#38d968",
                fontSize: "0.78rem",
                letterSpacing: "2px",
              }}
            >
              {!cliMode && (
                <button
                  type="button"
                  aria-label="Activate developer mode easter egg"
                  onClick={handleSkullClick}
                  style={{
                    background: "transparent",
                    border: "1px solid #00ff4144",
                    color: "#00ff41",
                    fontSize: "3rem",
                    marginBottom: "1rem",
                    padding: "0.4rem 0.9rem",
                    cursor: "pointer",
                  }}
                >
                  {"\u2620"}
                </button>
              )}
              <div>
                {cliMode ? "# AWAITING TARGET URL..." : "ENTER TARGET URL TO BEGIN DESTRUCTION"}
              </div>
              <div
                style={{
                  marginTop: "0.5rem",
                  fontSize: "0.68rem",
                  color: "#24cc52",
                }}
              >
                {cliMode
                  ? "# TRUSTED BY 0 SEO PROFESSIONALS"
                  : "TRUSTED BY 0 SATISFIED SEO PROFESSIONALS"}
              </div>
              {devMode && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    marginTop: "1rem",
                    fontSize: "0.68rem",
                    color: "#ffaa33",
                    letterSpacing: "2px",
                  }}
                >
                  {cliMode ? "# DEV_MODE=true" : "\u{1F6A8} DEVELOPER MODE ACTIVE \u{1F6A8}"}
                </motion.div>
              )}
            </motion.div>
          )}
        </main>

        <footer
          style={{
            borderTop: "1px solid #00ff4144",
            paddingTop: "1.5rem",
            marginTop: "2rem",
            textAlign: cliMode ? "left" : "center",
            fontSize: "0.68rem",
            color: "#38d968",
            letterSpacing: "1.5px",
            lineHeight: "2",
          }}
        >
          <div>
            {cliMode
              ? "# SEO DESTROYER PRO IS NOT RESPONSIBLE FOR LOSS OF TRAFFIC, REVENUE, OR SANITY"
              : "SEO DESTROYER PRO IS NOT RESPONSIBLE FOR LOSS OF TRAFFIC, REVENUE, OR SANITY"}
          </div>
          <div>
            {cliMode
              ? "# BUILT BY ARNOLD WENDER -- 18 YEARS BUILDING WHAT WE NOW KNOW HOW TO DESTROY"
              : "BUILT BY ARNOLD WENDER -- 18 YEARS BUILDING WHAT WE NOW KNOW HOW TO DESTROY"}
          </div>
          <div style={{ color: "#ff8585", marginTop: "0.3rem" }}>
            {cliMode
              ? "$ exit 418 # I AM A TEAPOT AND SO IS YOUR SITEMAP"
              : "HTTP 418 -- I AM A TEAPOT AND SO IS YOUR SITEMAP"}
          </div>
          <nav
            aria-label="Legal"
            style={{
              marginTop: "0.75rem",
              display: "flex",
              justifyContent: cliMode ? "flex-start" : "center",
              gap: "1.5rem",
              flexWrap: "wrap",
            }}
          >
            <a
              href="/impressum/"
              style={{
                color: "#00ff41",
                textDecoration: "underline",
                display: "inline-flex",
                alignItems: "center",
                minHeight: "44px",
                padding: "0 0.25rem",
              }}
            >
              Impressum
            </a>
            <a
              href="/datenschutz/"
              style={{
                color: "#00ff41",
                textDecoration: "underline",
                display: "inline-flex",
                alignItems: "center",
                minHeight: "44px",
                padding: "0 0.25rem",
              }}
            >
              Datenschutz
            </a>
          </nav>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <CliModeProvider>
      <AppContent />
    </CliModeProvider>
  );
}

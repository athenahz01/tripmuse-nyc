import React, { useEffect, useMemo, useRef, useState } from "react";

type Experience = {
  id: string;
  name: string;
  category: "food" | "museum" | "park" | "event";
  neighborhood?: string;
  borough?: string;
  lat?: number;
  lng?: number;
  rating?: number | null;
  priceTier?: number | null;
  isOpenNow?: boolean | null;
  hoursSummary?: string | null;
  shortDesc?: string;
  url?: string | null;
  tags?: string[];
  imageUrl?: string | null;
};

const CATEGORIES = [
  { id: "food", label: "Food & Coffee", emoji: "🍜" },
  { id: "museum", label: "Museums & Art", emoji: "🖼️" },
  { id: "park", label: "Parks & Viewpoints", emoji: "🌳" },
  { id: "event", label: "Events", emoji: "🎫" },
] as const;

const INTERESTS = [
  "Foodie",
  "Coffee",
  "Art",
  "Outdoors",
  "Live Music",
  "Nightlife",
  "Architecture",
  "Hidden Gems",
] as const;

function dollars(n?: number | null) {
  if (!n || n < 1) return "";
  return Array(Math.min(4, Math.max(1, Math.floor(n)))).fill("$").join("");
}

function clsx(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(" ");
}

const LS_KEY = "tripmuseNYC_state_v1";

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveState(state: any) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {}
}

const CATEGORY_EMOJI: Record<string, string> = {
  food: "🍽️",
  museum: "🖼️",
  park: "🌆",
  event: "🎟️",
};

export default function App() {
  const saved = loadState();
  const [category, setCategory] = useState<string>(CATEGORIES[0].id);
  const [interests, setInterests] = useState<string[]>(saved?.interests || []);
  const [likes, setLikes] = useState<Experience[]>([]);
  const [showShortlist, setShowShortlist] = useState(false);
  const [infoItem, setInfoItem] = useState<Experience | null>(null);
  const [cards, setCards] = useState<Experience[]>([]);
  const [needsOnboarding, setNeedsOnboarding] = useState(!saved);
  const [isResetting, setIsResetting] = useState(false);
  const [showResetSuccess, setShowResetSuccess] = useState(false);

  useEffect(() => {
    saveState({ interests });
  }, [interests]);

  useEffect(() => {
    fetchDeck(category);
  }, [category]);

  useEffect(() => {
    fetchShortlist();
  }, []);

  async function fetchDeck(cat: string) {
    const res = await fetch(`/api/deck?category=${encodeURIComponent(cat)}`, { credentials: "include" });
    const data = await res.json();
    setCards(data);
  }

  async function fetchShortlist() {
    const res = await fetch("/api/shortlist", { credentials: "include" });
    const data = await res.json();
    setLikes(data);
  }

  async function postSwipe(id: string, action: "like" | "pass") {
    await fetch("/api/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ experienceId: id, action })
    });
  }

  async function handleSwipe(item: Experience, dir: "left" | "right") {
    await postSwipe(item.id, dir === "right" ? "like" : "pass");
    if (dir === "right") {
      await fetchShortlist();
    }
    setCards((arr) => arr.filter((x) => x.id !== item.id));
  }

  async function removeFromShortlist(id: string) {
    // Remove from server by creating a pass record
    await fetch("/api/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ experienceId: id, action: "pass" })
    });
    
    // Refresh shortlist
    await fetchShortlist();
  }

  async function resetDeck() {
    setIsResetting(true);
    try {
      // Clear all swipe history by making a request to reset
      await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include"
      });
      
      // Refresh the deck
      await fetchDeck(category);
      
      // Show success message
      setShowResetSuccess(true);
      setTimeout(() => setShowResetSuccess(false), 3000);
    } catch (error) {
      console.error('Error resetting deck:', error);
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-50">
      <TopBar onOpenShortlist={() => setShowShortlist(true)} />
      <Tabs value={category} onChange={setCategory} />

      {/* Success Toast */}
      {showResetSuccess && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-green-500 text-white px-6 py-3 rounded-xl shadow-lg">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>Deck reset successfully!</span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-4xl px-4">
        <SwipeDeck
          items={cards}
          onSwipe={handleSwipe}
          onOpenInfo={(item) => setInfoItem(item)}
          onReset={resetDeck}
          isResetting={isResetting}
        />

        <div className="mt-6 mb-12 text-center text-xs text-neutral-500">
          Tip: Use ← / → to pass or like. Press “i” for info.
        </div>
      </div>

      <ShortlistDrawer
        open={showShortlist}
        likes={likes}
        onClose={() => setShowShortlist(false)}
        onRemove={removeFromShortlist}
      />

      {infoItem && <InfoModal item={infoItem} onClose={() => setInfoItem(null)} />}
      {needsOnboarding && (
        <Onboarding
          onDone={(picked) => {
            setInterests(picked);
            setNeedsOnboarding(false);
          }}
        />
      )}
    </div>
  );
}

function TopBar({ onOpenShortlist }: { onOpenShortlist: () => void }) {
  return (
    <div className="sticky top-0 z-20 backdrop-blur bg-white/70 dark:bg-neutral-900/70 border-b border-neutral-200 dark:border-neutral-800">
      <div className="mx-auto max-w-4xl px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🗽</span>
          <h1 className="text-xl font-semibold">TripMuse NYC · Demo</h1>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="text-xs text-neutral-500 hidden md:inline">← / →</kbd>
          <button
            onClick={onOpenShortlist}
            className="px-3 py-1.5 rounded-xl bg-black text-white text-sm hover:opacity-90"
          >
            Shortlist
          </button>
        </div>
      </div>
    </div>
  );
}

function Tabs({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-3">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => onChange(c.id)}
            className={clsx(
              "rounded-2xl border px-3 py-2 text-sm flex items-center justify-center gap-2",
              value === c.id
                ? "bg-black text-white border-black"
                : "bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            )}
          >
            <span className="text-lg">{c.emoji}</span>
            <span>{c.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function InfoModal({ item, onClose }: { item: Experience | null; onClose: () => void }) {
  const [weather, setWeather] = useState<{ temp_max: number; precip_probability_max: number } | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Check if this is an outdoor venue (park or has outdoor tags)
  const isOutdoor = item?.category === 'park' || (item?.tags || []).some(tag => 
    ['outdoor', 'park', 'beach', 'garden', 'viewpoint'].includes(tag.toLowerCase())
  );

  // Fetch weather data for outdoor venues
  useEffect(() => {
    if (item && isOutdoor && item.lat && item.lng && !weather && !weatherLoading) {
      setWeatherLoading(true);
      fetch(`/api/weather?lat=${item.lat}&lng=${item.lng}`)
        .then(res => res.json())
        .then(data => {
          if (data.temp_max !== undefined && data.precip_probability_max !== undefined) {
            setWeather(data);
          }
        })
        .catch(error => {
          console.warn('Weather fetch failed:', error);
        })
        .finally(() => {
          setWeatherLoading(false);
        });
    }
  }, [item, isOutdoor, weather, weatherLoading]);

  if (!item) return null;
  
  const mapsHref = item.lat && item.lng
    ? `https://www.google.com/maps?q=${item.lat},${item.lng}`
    : `https://www.google.com/maps/search/${encodeURIComponent(item.name + " NYC")}`;

  // Determine weather hint
  const showWeatherHint = weather && weather.precip_probability_max < 30;
  
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-lg font-semibold mb-1">{item.name}</div>
            <div className="text-sm text-neutral-500">{item.neighborhood} • {item.borough}</div>
          </div>
          <button onClick={onClose} className="text-neutral-500 hover:text-neutral-800">✕</button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <Badge label={(item.rating ? `★ ${item.rating.toFixed(1)}` : "") || "—"} />
          <Badge label={dollars(item.priceTier) || "—"} />
          <Badge label={item.isOpenNow ? "Open now" : "—"} />
          <Badge label={(item.tags && item.tags.join(" · ")) || "—"} />
        </div>

        {/* Weather hint for outdoor venues */}
        {isOutdoor && (
          <div className="mt-3">
            {weatherLoading ? (
              <div className="text-xs text-neutral-500">Checking weather...</div>
            ) : weather ? (
              <div className="text-xs text-neutral-600 dark:text-neutral-400">
                Today: {Math.round(weather.temp_max)}°F, {weather.precip_probability_max}% chance of rain
                {showWeatherHint && (
                  <div className="mt-1 text-green-600 dark:text-green-400 font-medium">
                    ☀ Good for outdoors today
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}

        <div className="mt-3 text-sm">
          <p className="text-neutral-700 dark:text-neutral-300">{item.shortDesc}</p>
          {item.hoursSummary && (
            <p className="mt-2 text-neutral-500">Hours: {item.hoursSummary}</p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <a href={mapsHref} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-xl border hover:bg-neutral-50 dark:hover:bg-neutral-800">Open in Maps</a>
          {item.url && (
            <a href={item.url} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-xl border hover:bg-neutral-50 dark:hover:bg-neutral-800">Official Site</a>
          )}
        </div>
      </div>
    </div>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-1 text-center text-xs text-neutral-700 dark:text-neutral-300">
      {label}
    </div>
  );
}

function PlaceholderImage({ category, imageUrl }: { category: string; imageUrl?: string | null }) {
  const emoji = CATEGORY_EMOJI[category] || "📍";
  
  if (imageUrl) {
    return (
      <img 
        src={imageUrl} 
        alt=""
        className="w-full h-full object-cover rounded-t-3xl"
        onError={(e) => {
          // Fallback to emoji if image fails to load
          const target = e.target as HTMLImageElement;
          target.style.display = 'none';
          const parent = target.parentElement;
          if (parent) {
            parent.innerHTML = `<div class="w-full h-full rounded-t-3xl bg-gradient-to-br from-neutral-200 to-neutral-100 dark:from-neutral-800 dark:to-neutral-700 flex items-center justify-center text-5xl"><span>${emoji}</span></div>`;
          }
        }}
      />
    );
  }
  
  return (
    <div className="w-full h-full rounded-t-3xl bg-gradient-to-br from-neutral-200 to-neutral-100 dark:from-neutral-800 dark:to-neutral-700 flex items-center justify-center text-5xl">
      <span>{emoji}</span>
    </div>
  );
}

function ExperienceCard({ 
  experience, 
  drag, 
  onPointerDown, 
  onPointerMove, 
  onPointerUp, 
  onSwipe, 
  onOpenInfo 
}: {
  experience: Experience;
  drag: { x: number; y: number; active: boolean; velocity: { x: number; y: number } };
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: () => void;
  onSwipe: (dir: "left" | "right") => void;
  onOpenInfo: () => void;
}) {
  // Calculate stamp opacity based on drag distance
  const stampOpacity = Math.min(Math.abs(drag.x) / 120, 1);
  
  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className={clsx(
        "relative w-full max-w-sm h-[500px] rounded-3xl overflow-hidden cursor-grab active:cursor-grabbing",
        "transition-all duration-200 ease-out",
        // Enhanced card-like styling with more depth
        "bg-white dark:bg-neutral-900 shadow-card border-0",
        // More pronounced hover effects
        "hover:translate-y-[-12px] hover:shadow-card-hover hover:rotate-2",
        // Disable hover effects when dragging
        drag.active && "hover:translate-y-0 hover:shadow-card hover:rotate-0"
      )}
      style={{
        transform: `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x * 0.04}deg)`,
        transition: drag.active ? "none" : "transform 200ms cubic-bezier(0.25, 0.46, 0.45, 0.94)",
      }}
    >
            {/* Card header with image */}
      <div className="relative h-48 overflow-hidden rounded-t-3xl">
        <PlaceholderImage category={experience.category} imageUrl={experience.imageUrl} />
        
        {/* Enhanced gradient overlay for better text contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        
        {/* Category badge */}
        <div className="absolute top-3 left-3">
          <div className="px-2 py-1 rounded-full bg-white/95 dark:bg-black/95 backdrop-blur-sm text-gray-900 dark:text-white text-xs font-semibold shadow-lg border border-white/20 dark:border-black/20">
            {experience.category.charAt(0).toUpperCase() + experience.category.slice(1)}
          </div>
        </div>
        
        {/* Status badges overlay */}
        <div className="absolute top-3 right-3 flex flex-col gap-1">
          {experience.isOpenNow && (
            <div className="px-2 py-1 rounded-full bg-green-500/95 backdrop-blur-sm text-white text-xs font-semibold shadow-lg border border-green-400/30">
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
                <span>Open Now</span>
              </div>
            </div>
          )}
          
          {(experience.tags || []).some(tag => 
            ['outdoor', 'park', 'beach', 'garden', 'viewpoint'].includes(tag.toLowerCase())
          ) && (
            <div className="px-2 py-1 rounded-full bg-blue-500/95 backdrop-blur-sm text-white text-xs font-semibold shadow-lg border border-blue-400/30 flex items-center gap-1">
              <span>☀</span>
              <span>Outdoor</span>
            </div>
          )}
        </div>

        {/* Rating and price overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
          <div className="flex items-center gap-2">
            {experience.rating && (
              <div className="px-2 py-1 rounded-full bg-black/70 backdrop-blur-sm text-white text-xs font-semibold border border-white/20">
                <div className="flex items-center gap-1">
                  <span className="text-yellow-400">★</span>
                  <span>{experience.rating.toFixed(1)}</span>
                </div>
              </div>
            )}
          </div>
          
          {experience.priceTier && (
            <div className="px-2 py-1 rounded-full bg-black/70 backdrop-blur-sm text-white text-xs font-semibold border border-white/20">
              {dollars(experience.priceTier)}
            </div>
          )}
        </div>
      </div>

      {/* Card content */}
      <div className="p-4 bg-white dark:bg-neutral-900 rounded-b-3xl">
        {/* Title and location */}
        <div className="mb-3">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-tight mb-2">
            {experience.name}
          </h3>
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
            <span className="flex items-center gap-1">
              <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
              {experience.neighborhood}
            </span>
            <span className="text-gray-400">•</span>
            <span>{experience.borough}</span>
          </div>
        </div>

        {/* Description */}
        {experience.shortDesc && (
          <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed mb-3">
            {experience.shortDesc}
          </p>
        )}

        {/* Tags */}
        {experience.tags && experience.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {experience.tags.slice(0, 4).map((tag, index) => (
              <span
                key={index}
                className="px-2 py-1 rounded-full bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-300 text-xs font-medium border border-gray-200 dark:border-neutral-700"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Hours summary */}
        {experience.hoursSummary && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
            <span className="w-4 h-4 text-gray-400">🕒</span>
            <span>{experience.hoursSummary}</span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => onSwipe("left")}
            className="flex-1 px-3 py-2 bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors duration-200 border border-gray-200 dark:border-neutral-700 text-sm"
          >
            Pass
          </button>
          <button
            onClick={onOpenInfo}
            className="flex-1 px-3 py-2 bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors duration-200 border border-gray-200 dark:border-neutral-700 text-sm"
          >
            Info
          </button>
          <button
            onClick={() => onSwipe("right")}
            className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200 shadow-lg text-sm"
          >
            Like
          </button>
        </div>
      </div>

      {/* Swipe stamps */}
      <div className="pointer-events-none absolute inset-0">
        {drag.x > 60 && (
          <div 
            className="absolute top-8 left-8 rotate-[-12deg] px-4 py-3 rounded-xl border-3 border-green-500 text-green-600 text-lg font-bold bg-white/95 backdrop-blur-sm shadow-2xl"
            style={{ opacity: stampOpacity }}
          >
            LIKE
          </div>
        )}
        {drag.x < -60 && (
          <div 
            className="absolute top-8 right-8 rotate-[12deg] px-4 py-3 rounded-xl border-3 border-red-500 text-red-600 text-lg font-bold bg-white/95 backdrop-blur-sm shadow-2xl"
            style={{ opacity: stampOpacity }}
          >
            PASS
          </div>
        )}
      </div>
    </div>
  );
}

function SwipeDeck({
  items,
  onSwipe,
  onOpenInfo,
  onReset,
  isResetting,
}: {
  items: Experience[];
  onSwipe: (item: Experience, dir: "left" | "right") => void;
  onOpenInfo: (item: Experience) => void;
  onReset: () => void;
  isResetting: boolean;
}) {
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false, velocity: { x: 0, y: 0 } });
  const startRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const current = items[0];

  useEffect(() => {
    setDrag({ x: 0, y: 0, active: false, velocity: { x: 0, y: 0 } });
  }, [items.map(i => i.id).join(",")]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!current) return;
      if (e.key === "ArrowRight") handleSwipe("right");
      if (e.key === "ArrowLeft") handleSwipe("left");
      if (e.key.toLowerCase() === "i") onOpenInfo(current);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current]);

  function handleSwipe(dir: "left" | "right") {
    if (!current) return;
    const node = cardRef.current;
    if (node) {
      // Improved springy exit animation
      const exitDistance = dir === "right" ? 800 : -800;
      const exitRotation = dir === "right" ? 15 : -15;
      const exitY = -60;
      
      node.style.transition = "transform 200ms cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 200ms ease";
      node.style.transform = `translate(${exitDistance}px, ${exitY}px) rotate(${exitRotation}deg)`;
      node.style.opacity = "0";
      
      setTimeout(() => {
        onSwipe(current, dir);
        setDrag({ x: 0, y: 0, active: false, velocity: { x: 0, y: 0 } });
        if (node) {
          node.style.transition = "";
          node.style.transform = "";
          node.style.opacity = "";
        }
      }, 180);
    } else {
      onSwipe(current, dir);
    }
  }

  function onPointerDown(e: React.PointerEvent) {
    if (!current) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    startRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    setDrag({ x: 0, y: 0, active: true, velocity: { x: 0, y: 0 } });
    
    // Cancel any ongoing spring animation
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!drag.active || !startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    
    // Calculate velocity based on time difference
    const now = Date.now();
    const timeDiff = now - startRef.current.time;
    if (timeDiff > 0) {
      const velocityX = dx / timeDiff * 16; // 16ms = 60fps
      const velocityY = dy / timeDiff * 16;
      setDrag({ x: dx, y: dy, active: true, velocity: { x: velocityX, y: velocityY } });
    } else {
      setDrag({ x: dx, y: dy, active: true, velocity: drag.velocity });
    }
  }

  function onPointerUp() {
    if (!current) return;
    
    // Velocity-sensitive release threshold
    const velocityThreshold = 0.8; // pixels per ms
    const distanceThreshold = 120;
    
    // Check if velocity is high enough to trigger swipe
    if (Math.abs(drag.velocity.x) > velocityThreshold) {
      return handleSwipe(drag.velocity.x > 0 ? "right" : "left");
    }
    
    // Check if distance is far enough
    if (drag.x > distanceThreshold) {
      return handleSwipe("right");
    }
    if (drag.x < -distanceThreshold) {
      return handleSwipe("left");
    }
    
    // Spring back to center with improved physics
    springBack();
  }

  function springBack() {
    const node = cardRef.current;
    if (!node) return;
    
    const startX = drag.x;
    const startY = drag.y;
    const startTime = Date.now();
    const duration = 300; // Faster spring duration
    
    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Improved spring easing with bounce
      const springProgress = 1 - Math.pow(1 - progress, 4);
      const bounce = Math.sin(progress * Math.PI * 3) * Math.exp(-progress * 4) * 0.15;
      
      const currentX = startX * (1 - springProgress + bounce);
      const currentY = startY * (1 - springProgress + bounce);
      
      if (node) {
        node.style.transform = `translate(${currentX}px, ${currentY}px) rotate(${currentX * 0.04}deg)`;
      }
      
      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Reset to center
        setDrag({ x: 0, y: 0, active: false, velocity: { x: 0, y: 0 } });
        if (node) {
          node.style.transform = "";
          node.style.transition = "";
        }
        animationFrameRef.current = null;
      }
    }
    
    node.style.transition = "none";
    animationFrameRef.current = requestAnimationFrame(animate);
  }

  if (!current) {
    return (
      <div className="mt-6 text-center">
        <div className="text-sm text-neutral-500 mb-4">
          No more cards in this category. Try another tab or start over! ✨
        </div>
        <button
          onClick={onReset}
          disabled={isResetting}
          className={clsx(
            "px-4 py-2 rounded-lg font-medium transition-colors duration-200 shadow-lg",
            isResetting 
              ? "bg-gray-400 text-gray-200 cursor-not-allowed" 
              : "bg-blue-600 hover:bg-blue-700 text-white"
          )}
        >
          {isResetting ? "Resetting..." : "Start Over"}
        </button>
      </div>
    );
  }

  return (
    <div className="relative mt-6 h-[500px] select-none">
      <div className="absolute inset-0 flex items-center justify-center">
        <div ref={cardRef}>
          <ExperienceCard
            experience={current}
            drag={drag}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onSwipe={handleSwipe}
            onOpenInfo={() => onOpenInfo(current)}
          />
        </div>
      </div>
    </div>
  );
}

function ShortlistDrawer({ open, likes, onClose, onRemove }: { open: boolean; likes: Experience[]; onClose: () => void; onRemove: (id: string) => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-30" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="text-lg font-semibold">Shortlist</div>
          <button onClick={onClose} className="text-neutral-500 hover:text-neutral-800">✕</button>
        </div>
        <div className="mt-3 space-y-3">
          {likes.length === 0 && (
            <div className="text-sm text-neutral-500">No saved items yet. Like a few cards to build your list.</div>
          )}
          {likes.map((x) => (
            <div key={x.id} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium">{x.name}</div>
                  <div className="text-xs text-neutral-500">{x.neighborhood} • {x.borough}</div>
                </div>
                <button onClick={() => onRemove(x.id)} className="text-xs text-neutral-500 hover:text-neutral-800">Remove</button>
              </div>
              <div className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">{x.shortDesc}</div>
              <div className="mt-2 flex gap-2">
                {x.lat && x.lng ? (
                  <a className="text-xs underline" href={`https://www.google.com/maps?q=${x.lat},${x.lng}`} target="_blank" rel="noreferrer">Open in Maps</a>
                ) : (
                  <a className="text-xs underline" href={`https://www.google.com/maps/search/${encodeURIComponent(x.name + " NYC")}`} target="_blank" rel="noreferrer">Search Maps</a>
                )}
                {x.url && (
                  <a className="text-xs underline" href={x.url} target="_blank" rel="noreferrer">Official Site</a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Onboarding({ onDone }: { onDone: (picked: string[]) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  function toggle(t: string) {
    setPicked((arr) => (arr.includes(t) ? arr.filter((x) => x !== t) : [...arr, t]));
  }
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-white dark:bg-neutral-900 p-4">
      <div className="w-full max-w-lg">
        <div className="text-2xl font-semibold">What are you into?</div>
        <div className="text-neutral-500 mt-1">Pick 3–5 to personalize your deck.</div>
        <div className="mt-4 flex flex-wrap gap-2">
          {INTERESTS.map((t) => (
            <button
              key={t}
              onClick={() => toggle(t)}
              className={clsx(
                "px-3 py-1.5 rounded-full border text-sm",
                picked.includes(t)
                  ? "bg-black text-white border-black"
                  : "border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="mt-5 flex gap-2">
          <button
            onClick={() => onDone(picked)}
            className="px-4 py-2 rounded-xl bg-black text-white"
          >
            Start swiping
          </button>
          <button
            onClick={() => onDone([])}
            className="px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

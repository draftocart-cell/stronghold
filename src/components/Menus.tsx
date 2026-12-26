import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Play,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import {
  CharacterAppearance,
  Difficulty,
  GameSettings,
  WorldGenConfig,
} from '../game/types';
import { DIFFICULTIES, DIFFICULTY_LIST, formatPlaytime, generateSeed } from '../game/rules';
import { WorldSummary } from '../game/storage';
import { audio } from '../game/audio';
import { CharacterPreview } from './CharacterPreview';

const CrestLogo: React.FC = () => (
  <div className="flex flex-col items-center sh-fade-up">
    <div className="relative mb-3">
      <div
        aria-hidden="true"
        className="absolute inset-0 -m-4 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(224,173,88,0.28) 0%, rgba(224,173,88,0) 70%)' }}
      />
      <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true" className="relative drop-shadow-[0_10px_24px_rgba(0,0,0,0.78)]">
        <defs>
          <linearGradient id="shGoldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff0c9" />
            <stop offset="48%" stopColor="#e3b15c" />
            <stop offset="100%" stopColor="#9c6a22" />
          </linearGradient>
          <linearGradient id="shShieldFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#232c37" />
            <stop offset="100%" stopColor="#0f141a" />
          </linearGradient>
        </defs>
        {/* Crossed blades peeking behind crest */}
        <path d="M16 14 L23 14 L72 67 L66 73 L16 21 Z" fill="url(#shGoldGrad)" opacity="0.72" />
        <path d="M72 14 L65 14 L16 67 L22 73 L72 21 Z" fill="url(#shGoldGrad)" opacity="0.72" />
        {/* Outer shield */}
        <path
          d="M44 6 L72 16 L72 42 Q72 66 44 80 Q16 66 16 42 L16 16 Z"
          fill="url(#shShieldFill)"
          stroke="url(#shGoldGrad)"
          strokeWidth="3.2"
        />
        {/* Inner pinstripe */}
        <path
          d="M44 12 L66 20 L66 41 Q66 61 44 73 Q22 61 22 41 L22 20 Z"
          fill="none"
          stroke="#f5d598"
          strokeOpacity="0.32"
          strokeWidth="1"
        />
        {/* Stronghold keep tower */}
        <path
          d="M29 25 L34 25 L34 32 L40 32 L40 25 L48 25 L48 32 L54 32 L54 25 L59 25 L59 38 L55 38 L55 58 L33 58 L33 38 L29 38 Z"
          fill="url(#shGoldGrad)"
          stroke="#0c1015"
          strokeWidth="1.4"
        />
        <rect x="40.5" y="44" width="7" height="14" rx="3.5" fill="#12171e" />
        <circle cx="44" cy="19.5" r="2.2" fill="#f5d598" />
        <circle cx="24" cy="40" r="1.4" fill="#e0ad58" opacity="0.75" />
        <circle cx="64" cy="40" r="1.4" fill="#e0ad58" opacity="0.75" />
      </svg>
    </div>
    <h1 className="font-display sh-title-gold text-5xl sm:text-6xl md:text-7xl font-bold tracking-[0.17em] leading-none">
      STRONGHOLD
    </h1>
    <div className="flex items-center gap-3 mt-3 w-full max-w-[340px]" aria-hidden="true">
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#e0ad58]/80 to-[#f5d598]" />
      <div className="w-2 h-2 rotate-45 bg-[#f5d598] shadow-[0_0_8px_rgba(245,213,152,0.8)]" />
      <div className="flex-1 h-px bg-gradient-to-l from-transparent via-[#e0ad58]/80 to-[#f5d598]" />
    </div>
    <span
      className="mt-2 font-display text-[11px] sm:text-xs tracking-[0.38em] uppercase text-[#f0dfc0]"
      style={{ textShadow: '0 2px 10px rgba(0,0,0,0.9)' }}
    >
      Wilderness Survival
    </span>
  </div>
);

export const MainMenu: React.FC<{
  onPlay: () => void;
  onQuit: () => void;
  onOpenSettings: () => void;
  onOpenCustomize: () => void;
}> = ({ onPlay, onQuit, onOpenSettings, onOpenCustomize }) => {
  return (
    <div className="fixed inset-0 flex flex-col justify-between p-5 md:p-7 pointer-events-none">
      {/* Subtle cinematic radial vignette keeping the valley bright & clear */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 72% 68% at 50% 46%, rgba(8,12,18,0) 42%, rgba(8,12,18,0.44) 100%)',
        }}
      />

      {/* Top corner secondary buttons (exact 2 small corner buttons) */}
      <div className="relative z-10 flex items-start justify-between w-full pointer-events-none">
        <button
          type="button"
          onClick={() => { audio.playClick(); onOpenSettings(); }}
          className="sh-btn sh-btn-iron pointer-events-auto flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md border border-[#c9923e]/40 text-[#f2ece0] cursor-pointer whitespace-nowrap"
        >
          <SettingsIcon className="w-4 h-4 text-[#e0ad58]" />
          Settings
        </button>

        <button
          type="button"
          onClick={() => { audio.playClick(); onOpenCustomize(); }}
          className="sh-btn sh-btn-iron pointer-events-auto flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md border border-[#c9923e]/40 text-[#f2ece0] cursor-pointer whitespace-nowrap"
        >
          <User className="w-4 h-4 text-[#e0ad58]" />
          Character Customization
        </button>
      </div>

      {/* Centered crest title & two large primary buttons */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto gap-8 pointer-events-none pb-6">
        <CrestLogo />

        <div className="flex flex-col items-center gap-3.5 w-full max-w-[310px] pointer-events-auto sh-fade-up" style={{ animationDelay: '70ms' }}>
          <button
            type="button"
            data-start="true"
            onClick={() => { audio.playClick(); onPlay(); }}
            className="sh-btn sh-btn-gold w-full flex items-center justify-center gap-3 py-4 px-8 text-xl font-display font-bold tracking-[0.16em] rounded-md text-[#15100a] border border-[#f8dfab]/75 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            PLAY
          </button>

          <button
            type="button"
            onClick={() => { audio.playClick(); onQuit(); }}
            className="sh-btn sh-btn-iron w-full py-3.5 px-8 text-base font-display font-semibold tracking-[0.16em] rounded-md text-[#ece5d7] border border-[#c9923e]/35 cursor-pointer"
          >
            QUIT GAME
          </button>
        </div>
      </div>

      {/* Keycap-style borderless control strip along bottom safe margin */}
      <div
        className="fixed inset-x-0 bottom-0 z-10 py-3.5 px-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[#f2ece0] tracking-wide pointer-events-none bg-gradient-to-t from-black/72 via-black/32 to-transparent"
        style={{ textShadow: '0 2px 6px rgba(0,0,0,0.95)' }}
      >
        <span className="flex items-center gap-1.5"><kbd className="sh-key">WASD</kbd> Move</span>
        <span className="flex items-center gap-1.5"><kbd className="sh-key">LMB</kbd> Gather &amp; Fish</span>
        <span className="flex items-center gap-1.5"><kbd className="sh-key">E</kbd> Inventory</span>
        <span className="flex items-center gap-1.5"><kbd className="sh-key">C</kbd> Craft</span>
        <span className="flex items-center gap-1.5"><kbd className="sh-key">B</kbd> Build</span>
        <span className="flex items-center gap-1.5"><kbd className="sh-key">Esc</kbd> Pause</span>
      </div>
    </div>
  );
};

export const WorldSelectMenu: React.FC<{
  worlds: WorldSummary[];
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
  onCreateNew: () => void;
  onBack: () => void;
}> = ({ worlds, onLoad, onDelete, onCreateNew, onBack }) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const pendingWorld = worlds.find((w) => w.id === confirmDeleteId);

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-black/58">
      <div className="sh-panel sh-fade-up w-full max-w-2xl rounded-lg p-6 flex flex-col max-h-[86vh]">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#e0ad58]/60 to-transparent -mt-6 mb-5" aria-hidden="true" />
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => { audio.playClick(); onBack(); }}
            className="sh-btn flex items-center gap-2 text-sm text-[#cfd4db] hover:text-white px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <h2 className="font-display text-2xl font-bold tracking-wider text-[#f4efe4]">Select World</h2>
          <button
            type="button"
            onClick={() => { audio.playClick(); onCreateNew(); }}
            className="sh-btn flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded bg-[#c9923e] hover:bg-[#e0ad58] text-[#11151a] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Create New World
          </button>
        </div>

        <div className="stronghold-scroll overflow-y-auto space-y-2.5 pr-1 flex-1">
          {worlds.length === 0 ? (
            <div className="py-12 text-center text-[#9da4ad]">No saved worlds yet. Create your first realm to begin.</div>
          ) : (
            worlds.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-4 p-4 rounded-md bg-[#1c232d] border border-white/10 hover:border-[#c9923e]/45 transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-base text-[#f4efe4] truncate">{w.name}</div>
                  <div className="text-xs text-[#9da4ad] mt-1 font-mono-num">
                    <span>{DIFFICULTIES[w.difficulty].label}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Day {w.dayCount}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="capitalize">{(w.season || 'SPRING').toLowerCase()}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{formatPlaytime(w.playtimeSeconds)}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{new Date(w.lastPlayedAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => { audio.playClick(); onLoad(w.id); }}
                    className="sh-btn px-4 py-2 text-sm font-semibold rounded bg-[#c9923e] hover:bg-[#e0ad58] text-[#11151a] cursor-pointer"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete world ${w.name}`}
                    onClick={() => { audio.playClick(); setConfirmDeleteId(w.id); }}
                    className="sh-btn p-2 rounded bg-white/5 hover:bg-[#a63434]/80 text-[#cfd4db] hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {pendingWorld && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-lg bg-[#181e27] border border-[#c4453c]/50 p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-[#f4efe4] mb-2">Delete World?</h3>
            <p className="text-sm text-[#c4cad2] mb-6">
              Permanently delete <strong className="text-white">{pendingWorld.name}</strong>? All structures, inventory, and progress will be lost.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="sh-btn px-4 py-2 text-sm rounded bg-white/10 hover:bg-white/15 text-[#e8e2d5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.playClick();
                  onDelete(pendingWorld.id);
                  setConfirmDeleteId(null);
                }}
                className="sh-btn px-4 py-2 text-sm font-semibold rounded bg-[#b83737] hover:bg-[#d14343] text-white cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const CreateWorldMenu: React.FC<{
  onCreate: (name: string, difficulty: Difficulty, genConfig: WorldGenConfig, seed: number) => void;
  onBack: () => void;
}> = ({ onCreate, onBack }) => {
  const [name, setName] = useState('Ironhold Frontier');
  const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');
  const [seed, setSeed] = useState<number>(() => generateSeed());
  const [genConfig, setGenConfig] = useState<WorldGenConfig>({
    roughness: 'standard',
    biomeScale: 'standard',
    structureDensity: 'normal',
  });
  const [showImpossibleWarn, setShowImpossibleWarn] = useState(false);

  const selectedCfg = DIFFICULTIES[difficulty];

  const handleCreateClick = () => {
    if (!name.trim()) return;
    if (difficulty === 'IMPOSSIBLE') {
      setShowImpossibleWarn(true);
      return;
    }
    audio.playClick();
    onCreate(name.trim(), difficulty, genConfig, seed);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-black/60">
      <div className="sh-panel sh-fade-up w-full max-w-3xl rounded-lg p-6 flex flex-col max-h-[90vh]">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#e0ad58]/60 to-transparent -mt-6 mb-4" aria-hidden="true" />
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => { audio.playClick(); onBack(); }}
            className="sh-btn flex items-center gap-2 text-sm text-[#cfd4db] hover:text-white px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <h2 className="font-display text-2xl font-bold tracking-wider text-[#f4efe4]">Create New World</h2>
          <div className="w-16" />
        </div>

        <div className="stronghold-scroll overflow-y-auto space-y-5 pr-1 flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#c9c3b8]">World Name</span>
              <input
                type="text"
                value={name}
                maxLength={32}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter world name"
                className="px-3.5 py-2.5 rounded bg-[#0e1318] border border-white/15 text-[#f4efe4] focus:outline-none focus:border-[#e0ad58]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#c9c3b8]">Unique Seed</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="flex-1 px-3.5 py-2.5 rounded bg-[#0e1318] border border-white/15 text-[#f4efe4] font-mono-num focus:outline-none focus:border-[#e0ad58]"
                />
                <button
                  type="button"
                  aria-label="Randomize seed"
                  onClick={() => { audio.playClick(); setSeed(generateSeed()); }}
                  className="sh-btn px-3 rounded bg-white/10 hover:bg-white/15 text-[#e8e2d5] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </label>
          </div>

          {/* All 7 Exact Difficulty Modes */}
          <div>
            <div className="text-xs font-semibold text-[#c9c3b8] mb-2 flex items-center justify-between">
              <span>Difficulty (permanently locked to this world)</span>
              <span className="text-[#9da4ad] font-normal">10 procedural biomes · Seasons &amp; sky islands · No caves</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {DIFFICULTY_LIST.map((d) => {
                const active = d.id === difficulty;
                const severe = d.id === 'IMPOSSIBLE' || d.id === 'NIGHTMARE' || d.id === 'HARDCORE';
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => { audio.playClick(); setDifficulty(d.id); }}
                    className={`sh-btn py-2.5 px-2 text-xs font-semibold rounded border text-center cursor-pointer ${
                      active
                        ? severe
                          ? 'bg-[#8f2f2f] border-[#e67e73] text-white'
                          : 'bg-[#c9923e] border-[#f5d598] text-[#11151a]'
                        : 'bg-[#1b222b] border-white/10 text-[#cfd4db] hover:border-white/25'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 p-3 rounded bg-[#1b222b] border border-white/10 text-sm text-[#d9d4ca] flex items-start gap-2.5">
              <Shield className={`w-4 h-4 mt-0.5 shrink-0 ${difficulty === 'IMPOSSIBLE' || difficulty === 'NIGHTMARE' ? 'text-[#e06a5c]' : 'text-[#e0ad58]'}`} />
              <span>{selectedCfg.shortDesc}</span>
            </div>
          </div>

          {/* World Generation Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#c9c3b8]">Terrain Relief</span>
              <select
                value={genConfig.roughness}
                onChange={(e) => setGenConfig({ ...genConfig, roughness: e.target.value as WorldGenConfig['roughness'] })}
                className="px-3 py-2 rounded bg-[#0e1318] border border-white/15 text-[#f4efe4]"
              >
                <option value="calm">Calm</option>
                <option value="standard">Standard</option>
                <option value="rugged">Rugged</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#c9c3b8]">Biome Scale</span>
              <select
                value={genConfig.biomeScale}
                onChange={(e) => setGenConfig({ ...genConfig, biomeScale: e.target.value as WorldGenConfig['biomeScale'] })}
                className="px-3 py-2 rounded bg-[#0e1318] border border-white/15 text-[#f4efe4]"
              >
                <option value="compact">Compact</option>
                <option value="standard">Standard</option>
                <option value="expansive">Expansive</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#c9c3b8]">Structure Density</span>
              <select
                value={genConfig.structureDensity}
                onChange={(e) => setGenConfig({ ...genConfig, structureDensity: e.target.value as WorldGenConfig['structureDensity'] })}
                className="px-3 py-2 rounded bg-[#0e1318] border border-white/15 text-[#f4efe4]"
              >
                <option value="sparse">Sparse</option>
                <option value="normal">Normal</option>
                <option value="abundant">Abundant</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-white/10 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => { audio.playClick(); onBack(); }}
            className="sh-btn px-5 py-2.5 text-sm rounded bg-white/10 hover:bg-white/15 text-[#f0ebe0] cursor-pointer"
          >
            Back
          </button>
          <button
            type="button"
            data-start="true"
            disabled={!name.trim()}
            onClick={handleCreateClick}
            className="sh-btn px-7 py-2.5 text-sm font-display font-bold tracking-wider rounded bg-[#c9923e] hover:bg-[#e0ad58] text-[#11151a] disabled:opacity-45 cursor-pointer"
          >
            CREATE WORLD
          </button>
        </div>
      </div>

      {/* Impossible Warning Modal */}
      {showImpossibleWarn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-lg bg-[#1c1517] border border-[#e0584c]/70 p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-[#f0766c] mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-display text-xl font-bold">Impossible Mode Warning</h3>
            </div>
            <p className="text-sm text-[#e8dcdc] leading-relaxed mb-6">
              {DIFFICULTIES.IMPOSSIBLE.warning}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowImpossibleWarn(false)}
                className="sh-btn px-4 py-2 text-sm rounded bg-white/10 hover:bg-white/15 text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.playClick();
                  setShowImpossibleWarn(false);
                  onCreate(name.trim(), 'IMPOSSIBLE', genConfig, seed);
                }}
                className="sh-btn px-5 py-2 text-sm font-semibold rounded bg-[#b83232] hover:bg-[#d13f3f] text-white cursor-pointer"
              >
                Start Impossible
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const SettingsMenu: React.FC<{
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onBack: () => void;
}> = ({ settings, onChange, onBack }) => {
  const slider = (
    label: string,
    value: number,
    min: number,
    max: number,
    suffix: string,
    key: keyof GameSettings
  ) => (
    <label className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-[#e8e2d5] font-medium">{label}</span>
        <span className="font-mono-num text-[#e0ad58]">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange({ ...settings, [key]: Number(e.target.value) })}
        className="sh-range w-full cursor-pointer"
      />
    </label>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/62">
      <div className="sh-panel sh-fade-up w-full max-w-lg rounded-lg p-6">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#e0ad58]/60 to-transparent -mt-6 mb-5" aria-hidden="true" />
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-bold tracking-wider text-[#f4efe4]">Settings</h2>
          <button
            type="button"
            onClick={() => { audio.playClick(); onBack(); }}
            className="sh-btn px-4 py-1.5 text-sm rounded bg-white/10 hover:bg-white/15 text-[#f0ebe0] cursor-pointer"
          >
            Done
          </button>
        </div>

        <div className="space-y-5">
          {slider('Field of View (FOV)', settings.fov, 55, 100, '°', 'fov')}
          {slider('Render Distance', settings.renderDistance, 2, 5, ' chunks', 'renderDistance')}
          <div className="h-px bg-white/10" />
          {slider('Master Volume', settings.masterVolume, 0, 100, '%', 'masterVolume')}
          {slider('Music Volume', settings.musicVolume, 0, 100, '%', 'musicVolume')}
          {slider('Sound Effects Volume', settings.sfxVolume, 0, 100, '%', 'sfxVolume')}
        </div>
      </div>
    </div>
  );
};

const SKIN_SWATCHES = ['#f0cfb3', '#d4a37d', '#b8825b', '#8d5b3e', '#5a3824', '#c5d1cc'];
const HAIR_SWATCHES = ['#211a14', '#4a3322', '#7a5430', '#c49b56', '#8d3a24', '#9aa3ad'];
const CLOTH_SWATCHES = ['#4c5f48', '#2e4052', '#7a342c', '#5c4632', '#3d414a', '#8c6d3b'];
const ACCESSORIES: Array<{ id: CharacterAppearance['accessory']; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'hood', label: 'Hood' },
  { id: 'helm', label: 'Horned Helm' },
  { id: 'scarf', label: 'Scarf' },
  { id: 'pauldrons', label: 'Pauldrons' },
  { id: 'quiver', label: 'Quiver' },
  { id: 'lantern', label: 'Lantern' },
];

export const CustomizeMenu: React.FC<{
  appearance: CharacterAppearance;
  onChange: (next: CharacterAppearance) => void;
  onBack: () => void;
}> = ({ appearance, onChange, onBack }) => {
  const swatchRow = (label: string, value: string, options: string[], key: keyof CharacterAppearance) => (
    <div>
      <div className="text-xs font-semibold text-[#c9c3b8] mb-2">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((hex) => (
          <button
            key={hex}
            type="button"
            aria-label={`${label} ${hex}`}
            onClick={() => { audio.playClick(); onChange({ ...appearance, [key]: hex }); }}
            style={{ backgroundColor: hex }}
            className={`w-8 h-8 rounded border-2 cursor-pointer transition-transform hover:scale-105 ${
              value === hex ? 'border-[#f5d598] scale-105' : 'border-white/20'
            }`}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-black/60">
      <div className="sh-panel sh-fade-up w-full max-w-3xl rounded-lg p-6 max-h-[90vh] overflow-y-auto stronghold-scroll">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#e0ad58]/60 to-transparent -mt-6 mb-5" aria-hidden="true" />
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => { audio.playClick(); onBack(); }}
            className="sh-btn flex items-center gap-2 text-sm text-[#cfd4db] hover:text-white px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <h2 className="font-display text-2xl font-bold tracking-wider text-[#f4efe4]">Character Customization</h2>
          <button
            type="button"
            onClick={() => { audio.playClick(); onBack(); }}
            className="sh-btn px-4 py-1.5 text-sm font-semibold rounded bg-[#c9923e] hover:bg-[#e0ad58] text-[#11151a] cursor-pointer"
          >
            Save
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-6 items-start">
          <CharacterPreview appearance={appearance} />

          <div className="space-y-4">
            {swatchRow('Skin Tone', appearance.skinTone, SKIN_SWATCHES, 'skinTone')}
            {swatchRow('Hair Color', appearance.hairColor, HAIR_SWATCHES, 'hairColor')}
            {swatchRow('Tunic Color', appearance.tunicColor, CLOTH_SWATCHES, 'tunicColor')}
            {swatchRow('Cloak Color', appearance.cloakColor, CLOTH_SWATCHES, 'cloakColor')}
            {swatchRow('Trousers Color', appearance.pantsColor, CLOTH_SWATCHES, 'pantsColor')}

            <div>
              <div className="text-xs font-semibold text-[#c9c3b8] mb-2">Accessory</div>
              <div className="flex flex-wrap gap-2">
                {ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => { audio.playClick(); onChange({ ...appearance, accessory: acc.id }); }}
                    className={`sh-btn px-3 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                      appearance.accessory === acc.id
                        ? 'bg-[#c9923e] border-[#f5d598] text-[#11151a]'
                        : 'bg-[#1b222b] border-white/15 text-[#cfd4db] hover:border-white/30'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

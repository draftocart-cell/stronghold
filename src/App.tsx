import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivePanelState,
  AppScreen,
  CharacterAppearance,
  Difficulty,
  GameSettings,
  HudSnapshot,
  WorldGenConfig,
} from './game/types';
import { StrongholdEngine } from './game/engine';
import {
  createNewWorld,
  deleteWorld,
  listWorlds,
  loadAppearance,
  loadSettings,
  loadWorld,
  saveAppearance,
  saveSettings,
  WorldSummary,
} from './game/storage';
import { audio } from './game/audio';
import {
  CreateWorldMenu,
  CustomizeMenu,
  MainMenu,
  SettingsMenu,
  WorldSelectMenu,
} from './components/Menus';
import { GameHud, GameOverModal, PauseMenu } from './components/GameHud';

const INITIAL_PANELS: ActivePanelState = {
  inventory: false,
  crafting: false,
  buildMode: false,
  activeStation: 'none',
  activeChestId: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StrongholdEngine | null>(null);

  const [screen, setScreen] = useState<AppScreen>('menu');
  const [settingsReturnTo, setSettingsReturnTo] = useState<'menu' | 'paused'>('menu');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [appearance, setAppearance] = useState<CharacterAppearance>(() => loadAppearance());
  const [worlds, setWorlds] = useState<WorldSummary[]>(() => listWorlds());
  const [panels, setPanels] = useState<ActivePanelState>(INITIAL_PANELS);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  const screenRef = useRef<AppScreen>(screen);
  screenRef.current = screen;
  const panelsRef = useRef<ActivePanelState>(panels);
  panelsRef.current = panels;

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    const mapped =
      screen === 'playing'
        ? 'playing'
        : screen === 'paused' || (screen === 'settings' && settingsReturnTo === 'paused')
          ? 'paused'
          : screen === 'gameover'
            ? 'gameover'
            : 'title';
    document.body.dataset.state = mapped;
  }, [screen, settingsReturnTo]);

  const handleTogglePanel = useCallback((key: 'inventory' | 'crafting' | 'build') => {
    const eng = engineRef.current;
    if (!eng) return;
    const cur = panelsRef.current;
    let next: ActivePanelState;
    if (key === 'inventory') {
      next = {
        ...cur,
        inventory: !cur.inventory,
        crafting: false,
        activeChestId: null,
      };
    } else if (key === 'crafting') {
      next = {
        ...cur,
        crafting: !cur.crafting,
        inventory: false,
        activeChestId: null,
      };
    } else {
      next = {
        ...cur,
        buildMode: !cur.buildMode,
        inventory: false,
        crafting: false,
        activeChestId: null,
      };
    }
    setPanels(next);
    eng.setPanels(next);
  }, []);

  const handlePauseToggle = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (screenRef.current === 'playing') {
      eng.setPaused(true);
      setScreen('paused');
    } else if (screenRef.current === 'paused') {
      eng.setPaused(false);
      setScreen('playing');
    }
  }, []);

  // Initialize Three.js engine once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const initialSettings = loadSettings();
    audio.updateSettings(initialSettings);

    const engine = new StrongholdEngine({
      mount,
      settings: initialSettings,
      onHudUpdate: (snap) => {
        setHud(snap);
        if (snap.activeChestId && !panelsRef.current.activeChestId) {
          const next = { ...panelsRef.current, inventory: true, crafting: false, activeChestId: snap.activeChestId };
          setPanels(next);
        }
      },
      onDeath: (snap) => {
        setHud(snap);
        setScreen('gameover');
      },
      onPauseToggle: () => {
        handlePauseToggle();
      },
      onPanelKey: (key) => {
        handleTogglePanel(key);
      },
    });
    engineRef.current = engine;

    // Support ?autostart=1 to jump straight into a world
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const existing = listWorlds();
      const targetWorld = existing.length > 0
        ? loadWorld(existing[0].id)
        : createNewWorld('Ironhold Demo', 'HARDCORE', {
            roughness: 'standard',
            biomeScale: 'standard',
            structureDensity: 'normal',
          });
      if (targetWorld) {
        engine.startWorld(targetWorld);
        setScreen('playing');
        setWorlds(listWorlds());
      }
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handlePauseToggle, handleTogglePanel]);

  const handlePlayClick = () => {
    const saved = listWorlds();
    setWorlds(saved);
    if (saved.length > 0) {
      setScreen('world_select');
    } else {
      setScreen('create_world');
    }
  };

  const handleCreateWorld = (
    name: string,
    difficulty: Difficulty,
    genConfig: WorldGenConfig,
    seed: number
  ) => {
    const eng = engineRef.current;
    if (!eng) return;
    const world = createNewWorld(name, difficulty, genConfig, seed);
    setWorlds(listWorlds());
    setPanels(INITIAL_PANELS);
    eng.startWorld(world);
    setScreen('playing');
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const handleLoadWorld = (id: string) => {
    const eng = engineRef.current;
    if (!eng) return;
    const world = loadWorld(id);
    if (!world) return;
    setPanels(INITIAL_PANELS);
    eng.startWorld(world);
    setScreen('playing');
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const handleDeleteWorld = (id: string) => {
    deleteWorld(id);
    setWorlds(listWorlds());
  };

  const handleSettingsChange = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  };

  const handleAppearanceChange = (next: CharacterAppearance) => {
    setAppearance(next);
    saveAppearance(next);
  };

  const handlePauseQuit = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.saveAndReturnToMenu();
    setPanels(INITIAL_PANELS);
    setWorlds(listWorlds());
    setScreen('menu');
  };

  const handleClosePanels = () => {
    setPanels(INITIAL_PANELS);
    engineRef.current?.closePanels();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#10151b]">
      {/* Isolated WebGL canvas container (never re-rendered on React HUD ticks) */}
      <div ref={mountRef} data-testid="game-canvas" className="fixed inset-0 z-0" />

      {screen === 'menu' && (
        <MainMenu
          onPlay={handlePlayClick}
          onQuit={() => setScreen('quit')}
          onOpenSettings={() => {
            setSettingsReturnTo('menu');
            setScreen('settings');
          }}
          onOpenCustomize={() => setScreen('customize')}
        />
      )}

      {screen === 'world_select' && (
        <WorldSelectMenu
          worlds={worlds}
          onLoad={handleLoadWorld}
          onDelete={handleDeleteWorld}
          onCreateNew={() => setScreen('create_world')}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'create_world' && (
        <CreateWorldMenu
          onCreate={handleCreateWorld}
          onBack={() => setScreen(worlds.length > 0 ? 'world_select' : 'menu')}
        />
      )}

      {screen === 'settings' && (
        <SettingsMenu
          settings={settings}
          onChange={handleSettingsChange}
          onBack={() => setScreen(settingsReturnTo)}
        />
      )}

      {screen === 'customize' && (
        <CustomizeMenu
          appearance={appearance}
          onChange={handleAppearanceChange}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'playing' && hud && (
        <GameHud
          hud={hud}
          panels={panels}
          onSelectHotbar={(idx) => engineRef.current?.setSelectedHotbar(idx)}
          onTogglePanel={handleTogglePanel}
          onClosePanels={handleClosePanels}
          onMoveSlot={(ft, fk, tt, tk) => engineRef.current?.moveSlot(ft, fk, tt, tk)}
          onUseSlot={(container, idx) => engineRef.current?.consumeItemAt(container, idx)}
          onDiscardSlot={(container, idx) => engineRef.current?.discardSlot(container, idx)}
          onCraft={(recipeId) => engineRef.current?.craftRecipe(recipeId)}
          onFishingHold={(holding) => engineRef.current?.setFishingHold(holding)}
          onCancelFishing={() => engineRef.current?.cancelFishing()}
        />
      )}

      {screen === 'paused' && (
        <PauseMenu
          onResume={() => {
            engineRef.current?.setPaused(false);
            setScreen('playing');
          }}
          onSettings={() => {
            setSettingsReturnTo('paused');
            setScreen('settings');
          }}
          onQuit={handlePauseQuit}
        />
      )}

      {screen === 'gameover' && hud && (
        <GameOverModal
          hud={hud}
          onRespawn={() => {
            engineRef.current?.respawnPlayer();
            setScreen('playing');
          }}
          onMenu={handlePauseQuit}
        />
      )}

      {screen === 'quit' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1218]/94 p-6">
          <div className="max-w-sm w-full text-center p-8 rounded-lg bg-[#151b23] border border-[#c9923e]/35">
            <h2 className="font-display text-2xl font-bold text-[#f4efe4] mb-2">Session Closed</h2>
            <p className="text-sm text-[#a8b0ba] mb-6">Your worlds and settings have been safely saved locally.</p>
            <button
              type="button"
              onClick={() => {
                audio.playClick();
                setScreen('menu');
              }}
              className="sh-btn px-6 py-2.5 text-sm font-display font-bold tracking-wider rounded bg-[#c9923e] hover:bg-[#e0ad58] text-[#11151a] cursor-pointer"
            >
              Relaunch Stronghold
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import {
  Backpack,
  Compass,
  Flame,
  Hammer,
  Heart,
  Home,
  Snowflake,
  Trash2,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { ActivePanelState, BodyPartId, HudSnapshot, InventorySlot } from '../game/types';
import { getItemDef, RECIPES } from '../game/items';
import {
  BODY_PART_LABELS,
  BODY_PART_ORDER,
  canCraftRecipe,
  countItem,
  DIFFICULTIES,
  formatDayClock,
  formatPlaytime,
} from '../game/rules';
import { ItemIcon } from './ItemIcon';
import { audio } from '../game/audio';

const BodyPartDoll: React.FC<{ parts: HudSnapshot['bodyParts']; lastHit: BodyPartId | null }> = ({ parts, lastHit }) => {
  const colorFor = (v: number) => {
    if (v <= 0) return '#991b1b';
    if (v < 35) return '#dc2626';
    if (v < 70) return '#d97706';
    return '#4d9b5f';
  };
  const strokeFor = (id: BodyPartId) => (lastHit === id ? '#fef08a' : '#11161d');

  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-md bg-[#12171e]/88 border border-[#c9923e]/30">
      <svg width="46" height="72" viewBox="0 0 46 72" aria-label="Body part health diagram">
        <circle cx="23" cy="11" r="7.5" fill={colorFor(parts.head)} stroke={strokeFor('head')} strokeWidth="2" />
        <rect x="14" y="20" width="18" height="23" rx="3" fill={colorFor(parts.chest)} stroke={strokeFor('chest')} strokeWidth="2" />
        <rect x="4" y="21" width="8" height="21" rx="3" fill={colorFor(parts.leftArm)} stroke={strokeFor('leftArm')} strokeWidth="2" />
        <rect x="34" y="21" width="8" height="21" rx="3" fill={colorFor(parts.rightArm)} stroke={strokeFor('rightArm')} strokeWidth="2" />
        <rect x="13" y="45" width="9" height="24" rx="3" fill={colorFor(parts.leftLeg)} stroke={strokeFor('leftLeg')} strokeWidth="2" />
        <rect x="24" y="45" width="9" height="24" rx="3" fill={colorFor(parts.rightLeg)} stroke={strokeFor('rightLeg')} strokeWidth="2" />
      </svg>
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono-num">
        {BODY_PART_ORDER.map((id) => (
          <div key={id} className="flex items-center justify-between gap-2">
            <span className="text-[#a8b0ba]">{BODY_PART_LABELS[id].replace('Left ', 'L.').replace('Right ', 'R.')}</span>
            <span className={parts[id] <= 0 ? 'text-[#f87171] font-bold' : parts[id] < 50 ? 'text-[#fbbf24]' : 'text-[#86efac]'}>
              {Math.round(parts[id])}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface DragRef {
  fromType: 'hotbar' | 'inventory' | 'equip' | 'chest';
  fromKey: number | 'head' | 'chest' | 'arms' | 'legs';
}

export const GameHud: React.FC<{
  hud: HudSnapshot;
  panels: ActivePanelState;
  onSelectHotbar: (idx: number) => void;
  onTogglePanel: (key: 'inventory' | 'crafting' | 'build') => void;
  onClosePanels: () => void;
  onMoveSlot: (
    ft: 'hotbar' | 'inventory' | 'equip' | 'chest',
    fk: number | 'head' | 'chest' | 'arms' | 'legs',
    tt: 'hotbar' | 'inventory' | 'equip' | 'chest',
    tk: number | 'head' | 'chest' | 'arms' | 'legs'
  ) => void;
  onUseSlot: (container: 'hotbar' | 'inventory', idx: number) => void;
  onDiscardSlot: (container: 'hotbar' | 'inventory', idx: number) => void;
  onCraft: (recipeId: string) => void;
  onFishingHold?: (holding: boolean) => void;
  onCancelFishing?: () => void;
}> = ({
  hud,
  panels,
  onSelectHotbar,
  onTogglePanel,
  onClosePanels,
  onMoveSlot,
  onUseSlot,
  onDiscardSlot,
  onCraft,
  onFishingHold,
  onCancelFishing,
}) => {
  const [dragRef, setDragRef] = useState<DragRef | null>(null);
  const [hoveredItem, setHoveredItem] = useState<InventorySlot | null>(null);
  const [craftTab, setCraftTab] = useState<'all' | 'hand' | 'tools' | 'vehicles' | 'armor' | 'building' | 'medical' | 'smelt'>('all');

  const dCfg = DIFFICULTIES[hud.difficulty];
  const anyPanel = panels.inventory || panels.crafting || Boolean(panels.activeChestId);
  const tempColor = hud.temperature < 35.5 ? '#60a5fa' : hud.temperature > 38.5 ? '#f87171' : '#e0ad58';

  const renderSlot = (
    slot: InventorySlot | null,
    type: 'hotbar' | 'inventory' | 'equip' | 'chest',
    keyVal: number | 'head' | 'chest' | 'arms' | 'legs',
    label?: string
  ) => {
    const def = slot ? getItemDef(slot.itemId) : null;
    const isSelected = type === 'hotbar' && keyVal === hud.selectedHotbar;
    const durPct = def?.maxDurability && slot?.durability !== undefined
      ? Math.max(0, Math.min(100, (slot.durability / def.maxDurability) * 100))
      : null;

    return (
      <div
        key={`${type}_${keyVal}`}
        draggable={Boolean(slot)}
        onDragStart={() => setDragRef({ fromType: type, fromKey: keyVal })}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (dragRef && !(dragRef.fromType === type && dragRef.fromKey === keyVal)) {
            onMoveSlot(dragRef.fromType, dragRef.fromKey, type, keyVal);
          }
          setDragRef(null);
        }}
        onMouseEnter={() => slot && setHoveredItem(slot)}
        onMouseLeave={() => setHoveredItem(null)}
        onClick={() => {
          if (type === 'hotbar' && typeof keyVal === 'number') onSelectHotbar(keyVal);
        }}
        onDoubleClick={() => {
          if (slot && (type === 'hotbar' || type === 'inventory') && typeof keyVal === 'number') {
            if (def?.category === 'food' || def?.category === 'medical') {
              onUseSlot(type, keyVal);
            } else if (def?.armorSlot) {
              onMoveSlot(type, keyVal, 'equip', def.armorSlot);
            }
          }
        }}
        className={`relative w-12 h-12 rounded flex items-center justify-center border cursor-pointer transition-colors ${
          isSelected
            ? 'bg-[#2a2318]/95 border-[#e0ad58]'
            : 'bg-[#1a2029]/90 border-white/15 hover:border-[#c9923e]/60'
        }`}
        title={def ? `${def.name}${slot && slot.quantity > 1 ? ` (${slot.quantity})` : ''}` : label}
      >
        {slot ? (
          <>
            <ItemIcon itemId={slot.itemId} size={30} />
            {slot.quantity > 1 && (
              <span className="absolute bottom-0.5 right-1 text-[10px] font-bold font-mono-num text-[#f4efe4]" style={{ textShadow: '0 1px 2px #000' }}>
                {slot.quantity}
              </span>
            )}
            {durPct !== null && (
              <div className="absolute bottom-0.5 left-1 right-1 h-1 bg-black/70 rounded-sm overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${durPct}%`,
                    backgroundColor: durPct > 50 ? '#4ade80' : durPct > 25 ? '#facc15' : '#f87171',
                  }}
                />
              </div>
            )}
          </>
        ) : label ? (
          <span className="text-[9px] text-[#7a828c] uppercase font-semibold">{label}</span>
        ) : null}
        {type === 'hotbar' && typeof keyVal === 'number' && (
          <span className="absolute top-0.5 left-1 text-[9px] font-mono-num text-[#9da4ad]">{keyVal + 1}</span>
        )}
      </div>
    );
  };

  const filteredRecipes = RECIPES.filter((r) => craftTab === 'all' || r.category === craftTab);

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-20">
      {/* Subtle peripheral hurt vignette */}
      {hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 120px rgba(185, 28, 28, ${Math.min(0.7, hud.damageFlash * 0.7)})`,
          }}
        />
      )}

      {/* Top-Left Survival Vitals */}
      <div className="fixed top-4 left-4 flex flex-col gap-2">
        <div className="px-3.5 py-2.5 rounded-md bg-gradient-to-b from-[#171e27]/92 to-[#0e1319]/92 border border-[#c9923e]/35 shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex flex-col gap-2 min-w-[208px]">
          {/* Health Bar */}
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#eb6256] shrink-0" />
            <div className="flex-1 h-2.5 bg-black/65 rounded-sm overflow-hidden border border-white/10">
              <div className="h-full bg-gradient-to-r from-[#a8312a] to-[#df5147] transition-all duration-150" style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }} />
            </div>
            <span className="w-8 text-right text-xs font-mono-num font-bold text-[#f4efe4]">{hud.hp}</span>
          </div>

          {/* Hunger (Normal+) */}
          {dCfg.hungerEnabled && (
            <div className="flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#e5a64d] shrink-0" />
              <div className="flex-1 h-2 bg-black/65 rounded-sm overflow-hidden border border-white/10">
                <div className="h-full bg-gradient-to-r from-[#a86e22] to-[#e0a242] transition-all duration-150" style={{ width: `${Math.max(0, hud.hunger)}%` }} />
              </div>
              <span className="w-8 text-right text-xs font-mono-num text-[#e8e2d5]">{hud.hunger}</span>
            </div>
          )}

          {/* Stamina (Hard+) */}
          {dCfg.staminaEnabled && (
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#77d47f] shrink-0" />
              <div className="flex-1 h-2 bg-black/65 rounded-sm overflow-hidden border border-white/10">
                <div className="h-full bg-gradient-to-r from-[#3f8f49] to-[#6ec776] transition-all duration-100" style={{ width: `${Math.max(0, hud.stamina)}%` }} />
              </div>
              <span className="w-8 text-right text-xs font-mono-num text-[#e8e2d5]">{hud.stamina}</span>
            </div>
          )}

          {/* Temperature (Hard+) */}
          {dCfg.temperatureEnabled && (
            <div className="flex items-center justify-between text-xs pt-0.5 border-t border-white/10">
              <span className="flex items-center gap-1.5 text-[#a8b0ba]">
                {hud.ambientTemp < 5 ? <Snowflake className="w-3.5 h-3.5 text-[#60a5fa]" /> : <Flame className="w-3.5 h-3.5 text-[#f59e0b]" />}
                Ambient {hud.ambientTemp}°C
              </span>
              <span className="font-mono-num font-bold" style={{ color: tempColor }}>
                Body {hud.temperature.toFixed(1)}°C
              </span>
            </div>
          )}
        </div>

        {/* 6-Part Body Paper Doll on Hardcore+ */}
        {dCfg.bodyPartDamage && <BodyPartDoll parts={hud.bodyParts} lastHit={hud.lastDamagedPart} />}
      </div>

      {/* Top-Right Compass / Biome / Season / Clock */}
      <div className="fixed top-4 right-4 px-3.5 py-2 rounded-md bg-[#12171e]/88 border border-[#c9923e]/30 flex items-center gap-3 text-xs">
        <Compass className="w-4 h-4 text-[#e0ad58]" />
        <div className="flex items-center gap-2 font-mono-num text-[#f0ebe0]">
          <span className="font-semibold font-sans">{hud.biomeName}</span>
          <span className="text-[#9da4ad]" aria-hidden="true">·</span>
          <span className="font-sans capitalize text-[#e0ad58]">{hud.season.toLowerCase()}</span>
          <span className="text-[#9da4ad]" aria-hidden="true">·</span>
          <span>Day {hud.dayCount}</span>
          <span className="text-[#9da4ad]" aria-hidden="true">·</span>
          <span>{formatDayClock(hud.dayTime)}</span>
          <span className="text-[#9da4ad]" aria-hidden="true">·</span>
          <span className="capitalize text-[#c9c3b8]">{hud.weather}</span>
        </div>
      </div>

      {/* Toast Notifications */}
      {hud.toast && (
        <div
          key={hud.toast.id}
          className={`fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded text-xs font-semibold border shadow-lg ${
            hud.toast.kind === 'success'
              ? 'bg-[#1a291e]/95 border-[#4d9b5f]/70 text-[#d8f3dc]'
              : hud.toast.kind === 'warn'
                ? 'bg-[#2c2214]/95 border-[#d99b43]/70 text-[#fde68a]'
                : hud.toast.kind === 'error'
                  ? 'bg-[#2c1517]/95 border-[#dc4c41]/70 text-[#fecaca]'
                  : 'bg-[#161c24]/95 border-[#c9923e]/50 text-[#f0ebe0]'
          }`}
        >
          {hud.toast.message}
        </div>
      )}

      {/* Center Crosshair & Interaction Prompt */}
      {!anyPanel && (
        <>
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center">
            <div className="relative w-5 h-5 flex items-center justify-center">
              <div className="w-1 h-1 rounded-full bg-[#f4efe4] shadow-[0_0_2px_#000]" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[#f4efe4]/55" />
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[#f4efe4]/55" />
            </div>
            {hud.targetName && (
              <div className="mt-3 px-2.5 py-1 rounded bg-[#12171e]/85 text-[11px] text-[#f0ebe0] flex flex-col items-center gap-1">
                <span>{hud.targetName}</span>
                {hud.targetMaxHp > 0 && hud.targetHp < hud.targetMaxHp && (
                  <div className="w-24 h-1.5 bg-black/70 rounded-sm overflow-hidden">
                    <div className="h-full bg-[#e0ad58]" style={{ width: `${Math.max(0, (hud.targetHp / hud.targetMaxHp) * 100)}%` }} />
                  </div>
                )}
              </div>
            )}
            {hud.interactPrompt && (
              <div className="mt-2 px-3 py-1.5 rounded bg-[#12171e]/92 border border-[#e0ad58]/50 text-xs font-semibold text-[#f5d598]">
                {hud.interactPrompt}
              </div>
            )}
          </div>
          {panels.buildMode && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded bg-[#12171e]/92 border border-[#c9923e]/50 text-xs text-[#f0ebe0]">
              Build Mode · Left-Click Place · R Rotate · X / Right-Click Remove · B Exit
            </div>
          )}
          {hud.pilotingVehicle && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded bg-[#12171e]/94 border border-[#e0ad58]/60 text-xs font-semibold text-[#f5d598]">
              {hud.pilotingVehicle === 'flying_boat'
                ? 'Skyship Airboat · W/S Fly · A/D Turn · SPACE Ascend · SHIFT Descend · E Disembark'
                : 'Timber Boat · W/S Sail · A/D Steer · E Disembark'}
            </div>
          )}
          {hud.fishing && hud.fishing.active && (
            <div className="fixed right-10 top-1/2 -translate-y-1/2 z-30 pointer-events-auto flex flex-col items-center gap-2 px-4 py-3.5 rounded-lg bg-[#121820]/94 border border-[#c9923e]/55 shadow-2xl">
              <div className="text-xs font-display font-bold tracking-wider text-[#f5d598]">
                {hud.fishing.phase === 'waiting' ? 'WAITING FOR BITE...' : `REEL IN: ${hud.fishing.fishName.toUpperCase()}`}
              </div>
              {hud.fishing.phase === 'reeling' && (
                <div className="flex items-stretch gap-3">
                  {/* Vertical catch bar */}
                  <div
                    className="relative w-8 h-48 rounded bg-[#0c1a26] border border-[#6ca0b5]/55 overflow-hidden select-none cursor-pointer"
                    onMouseDown={() => onFishingHold?.(true)}
                    onMouseUp={() => onFishingHold?.(false)}
                    onMouseLeave={() => onFishingHold?.(false)}
                  >
                    {/* Player catch zone */}
                    <div
                      className="absolute inset-x-0.5 rounded bg-[#52c472]/55 border border-[#86efac]"
                      style={{
                        height: `${hud.fishing.barWidth * 100}%`,
                        bottom: `${Math.max(0, (hud.fishing.barPos - hud.fishing.barWidth / 2) * 100)}%`,
                      }}
                    />
                    {/* Darting fish target */}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#f59e0b] border-2 border-[#fef08a] shadow"
                      style={{
                        bottom: `calc(${hud.fishing.fishPos * 100}% - 10px)`,
                      }}
                    />
                  </div>
                  {/* Progress bar */}
                  <div className="relative w-3.5 h-48 rounded bg-black/60 border border-white/15 overflow-hidden">
                    <div
                      className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#c9923e] to-[#facc15]"
                      style={{ height: `${hud.fishing.progress}%` }}
                    />
                  </div>
                </div>
              )}
              <div className="text-[10px] text-[#cfd4db] text-center">
                {hud.fishing.phase === 'waiting' ? 'Watch the bobber...' : 'Hold SPACE or Left-Click'}
              </div>
              <button
                type="button"
                onClick={() => onCancelFishing?.()}
                className="sh-btn px-3 py-1 text-[11px] rounded bg-white/10 hover:bg-white/20 text-[#f0ebe0] cursor-pointer"
              >
                Cancel (E)
              </button>
            </div>
          )}
        </>
      )}

      {/* Bottom Hotbar + Compact Quick Actions */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 px-2.5 py-2 rounded-md bg-[#12171e]/92 border border-[#c9923e]/35 shadow-xl">
          <div className="flex items-center gap-1.5">
            {hud.hotbar.map((slot, i) => renderSlot(slot, 'hotbar', i))}
          </div>
          <div className="w-px h-9 bg-white/15 mx-1" />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => { audio.playClick(); onTogglePanel('inventory'); }}
              title="Inventory (E / I)"
              aria-label="Open Inventory"
              className={`sh-btn p-2.5 rounded border cursor-pointer ${panels.inventory ? 'bg-[#c9923e] border-[#f5d598] text-[#11151a]' : 'bg-[#1a2029] border-white/15 text-[#e8e2d5] hover:border-[#c9923e]'}`}
            >
              <Backpack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => { audio.playClick(); onTogglePanel('crafting'); }}
              title="Crafting (C)"
              aria-label="Open Crafting"
              className={`sh-btn p-2.5 rounded border cursor-pointer ${panels.crafting ? 'bg-[#c9923e] border-[#f5d598] text-[#11151a]' : 'bg-[#1a2029] border-white/15 text-[#e8e2d5] hover:border-[#c9923e]'}`}
            >
              <Hammer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => { audio.playClick(); onTogglePanel('build'); }}
              title="Build Mode (B)"
              aria-label="Toggle Build Mode"
              className={`sh-btn p-2.5 rounded border cursor-pointer ${panels.buildMode ? 'bg-[#c9923e] border-[#f5d598] text-[#11151a]' : 'bg-[#1a2029] border-white/15 text-[#e8e2d5] hover:border-[#c9923e]'}`}
            >
              <Home className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Inventory & Armor & Chest Panel */}
      {(panels.inventory || panels.activeChestId) && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/58 p-4 pointer-events-auto">
          <div className="sh-panel sh-fade-up w-full max-w-2xl rounded-lg p-5">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#e0ad58]/60 to-transparent -mt-5 mb-4" aria-hidden="true" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-[#f4efe4]">
                {panels.activeChestId ? 'Storage Chest & Inventory' : 'Inventory & Equipment'}
              </h2>
              <button
                type="button"
                aria-label="Close inventory"
                onClick={onClosePanels}
                className="sh-btn p-1.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-5">
              {/* Armor Slots */}
              <div className="flex flex-col gap-2">
                <div className="text-xs font-semibold text-[#c9c3b8]">Armor Slots</div>
                <div className="grid grid-cols-2 gap-2">
                  {renderSlot(hud.equipment.head, 'equip', 'head', 'Head')}
                  {renderSlot(hud.equipment.chest, 'equip', 'chest', 'Chest')}
                  {renderSlot(hud.equipment.arms, 'equip', 'arms', 'Arms')}
                  {renderSlot(hud.equipment.legs, 'equip', 'legs', 'Legs')}
                </div>
                <div className="text-[11px] text-[#9da4ad] mt-1 leading-relaxed">
                  Drag items between slots. Double-click food, bandages, or armor to use or equip.
                </div>
                {hoveredItem && (
                  <div className="mt-2 p-2.5 rounded bg-[#0f141a] border border-white/10 text-xs">
                    <div className="font-semibold text-[#f5d598]">{getItemDef(hoveredItem.itemId).name}</div>
                    <div className="text-[#9da4ad] text-[11px] mt-1 leading-snug">{getItemDef(hoveredItem.itemId).description}</div>
                    {getItemDef(hoveredItem.itemId).attackDamage && (
                      <div className="text-[11px] text-[#e8e2d5] mt-1 font-mono-num">Damage: {getItemDef(hoveredItem.itemId).attackDamage}</div>
                    )}
                    {getItemDef(hoveredItem.itemId).armorDefense && (
                      <div className="text-[11px] text-[#e8e2d5] mt-1 font-mono-num">Armor: +{Math.round((getItemDef(hoveredItem.itemId).armorDefense || 0) * 100)}%</div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3">
                {panels.activeChestId && (
                  <div>
                    <div className="text-xs font-semibold text-[#c9c3b8] mb-1.5">Chest Storage (12 Slots)</div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {hud.activeChestSlots.map((slot, i) => renderSlot(slot, 'chest', i))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-xs font-semibold text-[#c9c3b8] mb-1.5">Pack (24 Slots)</div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {hud.inventory.map((slot, i) => renderSlot(slot, 'inventory', i))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#c9c3b8] mb-1.5">Hotbar</div>
                  <div className="grid grid-cols-9 gap-1.5">
                    {hud.hotbar.map((slot, i) => renderSlot(slot, 'hotbar', i))}
                  </div>
                </div>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragRef && (dragRef.fromType === 'hotbar' || dragRef.fromType === 'inventory') && typeof dragRef.fromKey === 'number') {
                      onDiscardSlot(dragRef.fromType, dragRef.fromKey);
                    }
                    setDragRef(null);
                  }}
                  className="mt-1 py-1.5 px-3 rounded border border-dashed border-white/20 text-[11px] text-[#9da4ad] flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Drag an item here to discard
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Crafting & Smelting Panel */}
      {panels.crafting && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/58 p-4 pointer-events-auto">
          <div className="sh-panel sh-fade-up w-full max-w-3xl rounded-lg p-5 flex flex-col max-h-[85vh]">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#e0ad58]/60 to-transparent -mt-5 mb-3" aria-hidden="true" />
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#f4efe4]">Crafting &amp; Smelting</h2>
                <div className="text-xs text-[#9da4ad] mt-0.5">
                  Nearby:
                  <span className={hud.nearbyStations.crafting_table ? 'text-[#86efac] ml-1.5' : 'text-[#9da4ad] ml-1.5'}>
                    {hud.nearbyStations.crafting_table ? 'Crafting Table Ready' : 'No Crafting Table'}
                  </span>
                  <span className="mx-1.5">·</span>
                  <span className={hud.nearbyStations.furnace ? 'text-[#86efac]' : 'text-[#9da4ad]'}>
                    {hud.nearbyStations.furnace ? 'Furnace Ready' : 'No Furnace'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close crafting"
                onClick={onClosePanels}
                className="sh-btn p-1.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {(['all', 'hand', 'tools', 'vehicles', 'armor', 'building', 'medical', 'smelt'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => { audio.playClick(); setCraftTab(tab); }}
                  className={`sh-btn px-3 py-1.5 text-xs font-semibold rounded capitalize cursor-pointer ${
                    craftTab === tab ? 'bg-[#c9923e] text-[#11151a]' : 'bg-[#1b222b] text-[#cfd4db] hover:bg-[#242d38]'
                  }`}
                >
                  {tab === 'smelt' ? 'Furnace' : tab === 'vehicles' ? 'Boats & Air' : tab}
                </button>
              ))}
            </div>

            <div className="stronghold-scroll overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2.5 pr-1 flex-1">
              {filteredRecipes.map((r) => {
                const out = getItemDef(r.outputId);
                const status = canCraftRecipe(r, hud.hotbar, hud.inventory, hud.nearbyStations);
                return (
                  <div
                    key={r.id}
                    className={`p-3 rounded border flex items-center justify-between gap-3 ${
                      status.ok ? 'bg-[#1c242e] border-white/15' : 'bg-[#161b22] border-white/8 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded bg-[#11161d] border border-white/10 flex items-center justify-center shrink-0">
                        <ItemIcon itemId={r.outputId} size={26} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#f4efe4] truncate">
                          {out.name} {r.outputQty > 1 ? `×${r.outputQty}` : ''}
                        </div>
                        <div className="text-[11px] text-[#9da4ad] flex flex-wrap gap-x-2">
                          {r.ingredients.map((ing) => {
                            const have = countItem(hud.hotbar, hud.inventory, ing.itemId);
                            const enough = have >= ing.quantity;
                            return (
                              <span key={ing.itemId} className={enough ? 'text-[#86efac]' : 'text-[#f87171]'}>
                                {ing.quantity} {getItemDef(ing.itemId).name} ({have})
                              </span>
                            );
                          })}
                        </div>
                        {r.station !== 'none' && (
                          <div className="text-[10px] text-[#e0ad58] mt-0.5">
                            Requires {r.station === 'crafting_table' ? 'Crafting Table' : 'Stone Furnace'}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!status.ok}
                      onClick={() => onCraft(r.id)}
                      className="sh-btn px-3 py-1.5 text-xs font-semibold rounded bg-[#c9923e] hover:bg-[#e0ad58] text-[#11151a] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shrink-0"
                    >
                      Craft
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const PauseMenu: React.FC<{
  onResume: () => void;
  onSettings: () => void;
  onQuit: () => void;
}> = ({ onResume, onSettings, onQuit }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 p-4">
    <div className="sh-panel sh-fade-up w-full max-w-sm rounded-lg p-7 flex flex-col items-center gap-3.5">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#e0ad58]/65 to-transparent -mt-7 mb-2" aria-hidden="true" />
      <h2 className="font-display sh-title-gold text-3xl font-bold tracking-[0.16em]">PAUSED</h2>
      <div className="flex items-center gap-2.5 w-full max-w-[160px] mb-2" aria-hidden="true">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent to-[#e0ad58]/70" />
        <div className="w-1.5 h-1.5 rotate-45 bg-[#f5d598]" />
        <div className="flex-1 h-px bg-gradient-to-l from-transparent to-[#e0ad58]/70" />
      </div>
      {/* EXACTLY THREE PRIMARY BUTTONS */}
      <button
        type="button"
        onClick={() => { audio.playClick(); onResume(); }}
        className="sh-btn sh-btn-gold w-full py-3.5 text-base font-display font-bold tracking-[0.14em] rounded-md text-[#15100a] border border-[#f8dfab]/75 cursor-pointer"
      >
        RESUME GAME
      </button>
      <button
        type="button"
        onClick={() => { audio.playClick(); onSettings(); }}
        className="sh-btn sh-btn-iron w-full py-3 text-base font-display font-semibold tracking-[0.14em] rounded-md border border-[#c9923e]/35 text-[#f0ebe0] cursor-pointer"
      >
        SETTINGS
      </button>
      <button
        type="button"
        onClick={() => { audio.playClick(); onQuit(); }}
        className="sh-btn sh-btn-iron w-full py-3 text-base font-display font-semibold tracking-[0.14em] rounded-md border border-white/15 hover:border-[#d14343]/70 text-[#ece5d7] cursor-pointer"
      >
        QUIT GAME
      </button>
    </div>
  </div>
);

export const GameOverModal: React.FC<{
  hud: HudSnapshot;
  onRespawn: () => void;
  onMenu: () => void;
}> = ({ hud, onRespawn, onMenu }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4">
    <div className="w-full max-w-md rounded-lg bg-[#1c1517]/96 border border-[#dc4c41]/60 shadow-2xl p-7 text-center">
      <h2 className="font-display text-3xl font-bold tracking-wider text-[#f87171] mb-2">YOU FELL</h2>
      <p className="text-sm text-[#e5d8d8] mb-5">{hud.deathCause || 'Overwhelmed by the wilderness'}</p>
      <div className="grid grid-cols-3 gap-2 mb-6 text-xs font-mono-num">
        <div className="p-2.5 rounded bg-black/35 border border-white/10">
          <div className="text-[#9da4ad] text-[10px]">Time</div>
          <div className="text-base text-[#f4efe4] font-bold">{formatPlaytime(hud.playtimeSeconds)}</div>
        </div>
        <div className="p-2.5 rounded bg-black/35 border border-white/10">
          <div className="text-[#9da4ad] text-[10px]">Foes Slain</div>
          <div className="text-base text-[#f4efe4] font-bold">{hud.mobsDefeated}</div>
        </div>
        <div className="p-2.5 rounded bg-black/35 border border-white/10">
          <div className="text-[#9da4ad] text-[10px]">Structures</div>
          <div className="text-base text-[#f4efe4] font-bold">{hud.structuresDiscovered}</div>
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          data-start="true"
          onClick={() => { audio.playClick(); onRespawn(); }}
          className="sh-btn w-full py-3 font-display font-bold tracking-wider rounded bg-[#c9923e] hover:bg-[#e0ad58] text-[#11151a] cursor-pointer"
        >
          Respawn
        </button>
        <button
          type="button"
          onClick={() => { audio.playClick(); onMenu(); }}
          className="sh-btn w-full py-2.5 font-display font-semibold tracking-wider rounded bg-white/10 hover:bg-white/15 text-[#f0ebe0] cursor-pointer"
        >
          Return to Menu
        </button>
      </div>
    </div>
  </div>
);

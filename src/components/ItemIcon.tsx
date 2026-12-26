import React from 'react';
import { getItemDef } from '../game/items';

export const ItemIcon: React.FC<{ itemId: string; size?: number }> = ({ itemId, size = 28 }) => {
  const def = getItemDef(itemId);
  const c = def.color;

  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="block shrink-0">
      {def.icon === 'axe' && (
        <g>
          <path d="M8 23 L20 6" stroke="#7c5230" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M13 7 Q22 5 23 13 L16 14 Q14 11 13 7 Z" fill={c} stroke="#1a1d21" strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      )}
      {def.icon === 'pickaxe' && (
        <g>
          <path d="M7 22 L19 9" stroke="#7c5230" strokeWidth="3" strokeLinecap="round" />
          <path d="M8 7 Q15 3 23 10 L21 13 Q15 8 10 10 Z" fill={c} stroke="#1a1d21" strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      )}
      {def.icon === 'sword' && (
        <g>
          <path d="M7 21 L12 16" stroke="#6a4526" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M9 13 L15 19" stroke="#c89b44" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M12 16 L22 5 L23 6 L14 18 Z" fill={c} stroke="#1a1d21" strokeWidth="1.4" strokeLinejoin="round" />
        </g>
      )}
      {def.icon === 'shovel' && (
        <g>
          <path d="M7 22 L18 11" stroke="#7c5230" strokeWidth="3" strokeLinecap="round" />
          <path d="M16 7 L22 6 L21 12 Q18 14 16 11 Z" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
        </g>
      )}
      {def.icon === 'log' && (
        <g>
          <rect x="4" y="10" width="20" height="9" rx="3" fill={c} stroke="#1a1d21" strokeWidth="1.6" />
          <ellipse cx="22" cy="14.5" rx="2.5" ry="4" fill="#c99c6d" stroke="#1a1d21" strokeWidth="1.3" />
          <line x1="7" y1="13" x2="17" y2="13" stroke="#5a381d" strokeWidth="1.2" />
        </g>
      )}
      {def.icon === 'plank' && (
        <g>
          <rect x="4" y="7" width="20" height="6" rx="1" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
          <rect x="4" y="15" width="20" height="6" rx="1" fill="#9c6c3f" stroke="#1a1d21" strokeWidth="1.5" />
        </g>
      )}
      {def.icon === 'stick' && (
        <g>
          <line x1="6" y1="22" x2="21" y2="6" stroke={c} strokeWidth="4" strokeLinecap="round" />
          <line x1="6" y1="22" x2="21" y2="6" stroke="#1a1d21" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="0 100" />
        </g>
      )}
      {(def.icon === 'stone' || def.icon === 'coal' || def.icon === 'ore' || def.icon === 'dirt' || def.icon === 'sand' || def.icon === 'resin') && (
        <g>
          <polygon points="7,20 5,12 12,6 21,9 23,18 16,22" fill={c} stroke="#1a1d21" strokeWidth="1.6" strokeLinejoin="round" />
          {def.icon === 'ore' && <circle cx="14" cy="13" r="3" fill="#d48c52" />}
          {def.icon === 'coal' && <polygon points="10,12 14,9 18,13 13,17" fill="#13161b" />}
        </g>
      )}
      {def.icon === 'ingot' && (
        <g>
          <polygon points="4,17 9,10 24,10 19,17" fill={c} stroke="#1a1d21" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="4,17 19,17 19,21 4,21" fill="#929ca6" stroke="#1a1d21" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="19,17 24,10 24,14 19,21" fill="#77818a" stroke="#1a1d21" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      )}
      {def.icon === 'fiber' && (
        <g>
          <path d="M8 22 Q10 10 14 6 M14 22 Q14 11 18 7 M19 22 Q18 14 22 10" stroke={c} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>
      )}
      {def.icon === 'cloth' && (
        <g>
          <rect x="6" y="7" width="16" height="14" rx="2" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
          <line x1="6" y1="12" x2="22" y2="12" stroke="#b9ad97" strokeWidth="1.2" />
          <line x1="6" y1="16" x2="22" y2="16" stroke="#b9ad97" strokeWidth="1.2" />
        </g>
      )}
      {def.icon === 'hide' && (
        <path d="M7 6 L21 6 L23 11 L20 15 L22 22 L6 22 L8 15 L5 11 Z" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
      )}
      {def.icon === 'bone' && (
        <g>
          <line x1="8" y1="20" x2="20" y2="8" stroke={c} strokeWidth="4" strokeLinecap="round" />
          <circle cx="7" cy="19" r="2.4" fill={c} stroke="#1a1d21" strokeWidth="1.2" />
          <circle cx="9" cy="21" r="2.4" fill={c} stroke="#1a1d21" strokeWidth="1.2" />
          <circle cx="19" cy="7" r="2.4" fill={c} stroke="#1a1d21" strokeWidth="1.2" />
          <circle cx="21" cy="9" r="2.4" fill={c} stroke="#1a1d21" strokeWidth="1.2" />
        </g>
      )}
      {def.icon === 'crystal' && (
        <polygon points="14,4 21,12 16,24 10,23 7,13" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
      )}
      {def.icon === 'relic' && (
        <g>
          <polygon points="14,4 22,9 20,21 14,24 8,21 6,9" fill={c} stroke="#1a1d21" strokeWidth="1.6" />
          <circle cx="14" cy="13" r="3.4" fill="#fff2c2" />
        </g>
      )}
      {(def.icon === 'berry' || def.icon === 'fig') && (
        <g>
          <circle cx="11" cy="16" r="5" fill={c} stroke="#1a1d21" strokeWidth="1.4" />
          <circle cx="18" cy="15" r="4.5" fill={c} stroke="#1a1d21" strokeWidth="1.4" />
          <path d="M13 11 Q15 6 19 8" stroke="#4f8236" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      )}
      {(def.icon === 'meat' || def.icon === 'cooked_meat') && (
        <g>
          <ellipse cx="14" cy="15" rx="9" ry="6.5" fill={c} stroke="#1a1d21" strokeWidth="1.6" />
          <circle cx="18" cy="15" r="2.3" fill="#e8e0d0" stroke="#1a1d21" strokeWidth="1" />
        </g>
      )}
      {(def.icon === 'bandage' || def.icon === 'splint' || def.icon === 'salve') && (
        <g>
          <rect x="6" y="7" width="16" height="14" rx="2.5" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
          <path d="M14 10 L14 18 M10 14 L18 14" stroke={def.icon === 'salve' ? '#1e4620' : '#b83232'} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
      {def.icon === 'helm' && (
        <path d="M6 19 L6 12 Q6 5 14 5 Q22 5 22 12 L22 19 L17 19 L17 14 L11 14 L11 19 Z" fill={c} stroke="#1a1d21" strokeWidth="1.6" />
      )}
      {def.icon === 'chest' && (
        <path d="M7 7 L11 5 L14 8 L17 5 L21 7 L23 12 L19 13 L19 22 L9 22 L9 13 L5 12 Z" fill={c} stroke="#1a1d21" strokeWidth="1.5" strokeLinejoin="round" />
      )}
      {def.icon === 'arms' && (
        <g>
          <rect x="5" y="9" width="7" height="11" rx="2" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
          <rect x="16" y="9" width="7" height="11" rx="2" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
        </g>
      )}
      {def.icon === 'legs' && (
        <g>
          <path d="M7 6 L13 6 L13 22 L8 22 L7 14 Z" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
          <path d="M15 6 L21 6 L21 14 L20 22 L15 22 Z" fill={c} stroke="#1a1d21" strokeWidth="1.5" />
        </g>
      )}
      {(def.icon === 'floor' || def.icon === 'wall' || def.icon === 'window' || def.icon === 'roof' || def.icon === 'door') && (
        <g>
          <rect x="5" y="6" width="18" height="16" rx="1.5" fill={c} stroke="#1a1d21" strokeWidth="1.6" />
          {def.icon === 'window' && <rect x="10" y="10" width="8" height="8" fill="#1e2c3a" stroke="#1a1d21" strokeWidth="1.2" />}
          {def.icon === 'door' && <rect x="10" y="10" width="8" height="12" fill="#4f331c" stroke="#1a1d21" strokeWidth="1.2" />}
          {def.icon === 'roof' && <polygon points="3,15 14,5 25,15" fill={c} stroke="#1a1d21" strokeWidth="1.5" />}
          {def.icon === 'floor' && <line x1="5" y1="14" x2="23" y2="14" stroke="#1a1d21" strokeWidth="1.2" />}
        </g>
      )}
      {(def.icon === 'table' || def.icon === 'furnace' || def.icon === 'chest_box') && (
        <g>
          <rect x="5" y="8" width="18" height="13" rx="1.5" fill={c} stroke="#1a1d21" strokeWidth="1.6" />
          {def.icon === 'furnace' && <rect x="10" y="13" width="8" height="7" fill="#ff7b29" stroke="#1a1d21" strokeWidth="1.2" />}
          {def.icon === 'chest_box' && <rect x="12" y="12" width="4" height="5" fill="#e0b84c" stroke="#1a1d21" strokeWidth="1" />}
        </g>
      )}
      {def.icon === 'fire' && (
        <g>
          <path d="M14 4 Q20 11 19 17 Q19 22 14 23 Q9 22 9 17 Q9 12 14 4 Z" fill="#f07e28" stroke="#1a1d21" strokeWidth="1.5" />
          <path d="M14 11 Q17 15 16 19 Q14 21 12 19 Q11 15 14 11 Z" fill="#ffd15c" />
        </g>
      )}
      {def.icon === 'string' && (
        <g>
          <path d="M8 22 Q5 14 14 12 Q23 10 20 5" stroke={c} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <circle cx="14" cy="14" r="6" fill="none" stroke={c} strokeWidth="2.2" />
          <circle cx="14" cy="14" r="3" fill="none" stroke="#8a7e67" strokeWidth="1.2" />
        </g>
      )}
      {def.icon === 'feather' && (
        <g>
          <path d="M8 23 Q12 10 22 5 Q21 15 12 20 Z" fill={c} stroke="#1a1d21" strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="7" y1="24" x2="20" y2="7" stroke="#5d584f" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}
      {def.icon === 'wool' && (
        <g>
          <circle cx="10" cy="15" r="5" fill={c} stroke="#1a1d21" strokeWidth="1.3" />
          <circle cx="17" cy="15" r="5" fill={c} stroke="#1a1d21" strokeWidth="1.3" />
          <circle cx="14" cy="11" r="5.2" fill={c} stroke="#1a1d21" strokeWidth="1.3" />
        </g>
      )}
      {def.icon === 'fish' && (
        <g>
          <polygon points="4,10 10,14 4,18" fill={c} stroke="#1a1d21" strokeWidth="1.4" strokeLinejoin="round" />
          <ellipse cx="16" cy="14" rx="8" ry="5" fill={c} stroke="#1a1d21" strokeWidth="1.4" />
          <circle cx="20" cy="13" r="1.2" fill="#1a1d21" />
        </g>
      )}
      {def.icon === 'rod' && (
        <g>
          <path d="M6 23 L19 5" stroke="#8f6338" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M19 5 Q23 11 22 20" stroke="#e8e0cf" strokeWidth="1.4" fill="none" />
          <circle cx="22" cy="21" r="1.8" fill="#e63946" />
        </g>
      )}
      {def.icon === 'boat' && (
        <g>
          <path d="M3 15 L25 15 L21 21 L7 21 Z" fill={c} stroke="#1a1d21" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="14" y1="7" x2="14" y2="15" stroke="#5a381d" strokeWidth="2" />
          <path d="M14 8 L21 13 L14 13 Z" fill="#efe6d3" stroke="#1a1d21" strokeWidth="1" />
        </g>
      )}
      {def.icon === 'airship' && (
        <g>
          <ellipse cx="14" cy="9" rx="9" ry="5" fill="#9c3228" stroke="#1a1d21" strokeWidth="1.4" />
          <line x1="14" y1="4" x2="14" y2="14" stroke="#e0ad58" strokeWidth="2.4" />
          <line x1="9" y1="13" x2="11" y2="18" stroke="#dfd5be" strokeWidth="1.2" />
          <line x1="19" y1="13" x2="17" y2="18" stroke="#dfd5be" strokeWidth="1.2" />
          <path d="M7 18 L21 18 L18 22 L10 22 Z" fill={c} stroke="#1a1d21" strokeWidth="1.4" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
};

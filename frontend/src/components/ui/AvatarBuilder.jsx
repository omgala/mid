import React, { useState } from 'react';
import { Sparkles, Dices, Shield, Check, RefreshCw, Palette } from 'lucide-react';
import { Avatar } from './Avatar';
import { Button } from './Button';

const AVATAR_STYLES = [
  { id: 'bottts', label: 'Reddit Bottts' },
  { id: 'adventurer', label: 'Snoo Adventurer' },
  { id: 'lorelei', label: 'Playful Anime' },
  { id: 'fun-emoji', label: 'Minimal Spirit' }
];

const COLOR_PALETTE = [
  { hex: '#0d9488', name: 'Teal Calm' },
  { hex: '#4f46e5', name: 'Indigo Wisdom' },
  { hex: '#0284c7', name: 'Sky Focus' },
  { hex: '#7c3aed', name: 'Lavender Peace' },
  { hex: '#e11d48', name: 'Rose Energy' },
  { hex: '#d97706', name: 'Amber Warmth' },
  { hex: '#16a34a', name: 'Emerald Balance' },
  { hex: '#334155', name: 'Slate Stealth' }
];

export const AvatarBuilder = ({
  avatarSeed = 'mindgrid-anonymous',
  avatarStyle = 'bottts',
  avatarBgColor = '#0d9488',
  onChange,
  className = ''
}) => {
  const [seed, setSeed] = useState(avatarSeed);
  const [style, setStyle] = useState(avatarStyle);
  const [bgColor, setBgColor] = useState(avatarBgColor);

  const handleRandomize = () => {
    const randomAdjectives = ['Cosmic', 'Gentle', 'Mindful', 'Curious', 'Quiet', 'Serene', 'Brave', 'Sunny', 'Zen', 'Astral'];
    const randomNouns = ['Snoo', 'Panda', 'Bot', 'Star', 'Cloud', 'Sage', 'Voyager', 'Nomad', 'River', 'Sparrow'];
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newSeed = `${randomAdjectives[Math.floor(Math.random() * randomAdjectives.length)]}-${randomNouns[Math.floor(Math.random() * randomNouns.length)]}-${randomNum}`;
    const newColor = COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)].hex;
    
    setSeed(newSeed);
    setBgColor(newColor);

    if (onChange) {
      onChange({
        avatarSeed: newSeed,
        avatarStyle: style,
        avatarBgColor: newColor
      });
    }
  };

  const handleStyleChange = (newStyle) => {
    setStyle(newStyle);
    if (onChange) {
      onChange({
        avatarSeed: seed,
        avatarStyle: newStyle,
        avatarBgColor: bgColor
      });
    }
  };

  const handleColorChange = (newColor) => {
    setBgColor(newColor);
    if (onChange) {
      onChange({
        avatarSeed: seed,
        avatarStyle: style,
        avatarBgColor: newColor
      });
    }
  };

  return (
    <div className={`p-5 rounded-3xl bg-gradient-to-br from-slate-50 to-calm-50/50 border border-slate-200/80 shadow-soft space-y-5 ${className}`}>
      <div className="flex flex-col sm:flex-row items-center gap-5">
        {/* Live Avatar Preview */}
        <div className="relative group">
          <Avatar
            seed={seed}
            style={style}
            bgColor={bgColor}
            size="2xl"
            showAnonymousBadge={true}
          />
          <div className="text-center mt-2">
            <span className="text-[11px] font-mono font-bold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200 shadow-2xs">
              {seed.length > 18 ? seed.substring(0, 18) + '...' : seed}
            </span>
          </div>
        </div>

        {/* Info & Randomizer */}
        <div className="flex-1 text-center sm:text-left space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[11px] font-bold border border-teal-200">
            <Shield className="w-3 h-3 text-teal-600" />
            <span>Reddit-Style Anonymous Persona</span>
          </div>
          <h4 className="text-sm font-bold text-slate-800">
            Keep your real face 100% private
          </h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Customize a unique, confidential persona. Other students, counselors, and peers will only see this anonymous avatar.
          </p>

          <Button
            type="button"
            onClick={handleRandomize}
            variant="secondary"
            size="sm"
            icon={Dices}
            className="mt-1"
          >
            Roll Random Avatar
          </Button>
        </div>
      </div>

      {/* Style & Palette Selection */}
      <div className="pt-3 border-t border-slate-200/60 space-y-3">
        {/* Avatar Styles */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
            Avatar Model Style
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {AVATAR_STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStyleChange(s.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all text-center border ${
                  style === s.id
                    ? 'bg-calm-700 text-white border-calm-700 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Color Palette */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2 flex items-center gap-1.5">
            <Palette className="w-3 h-3" />
            <span>Background Color Accent</span>
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            {COLOR_PALETTE.map((color) => (
              <button
                key={color.hex}
                type="button"
                onClick={() => handleColorChange(color.hex)}
                className={`w-7 h-7 rounded-xl transition-all flex items-center justify-center shadow-xs ${
                  bgColor === color.hex ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: color.hex }}
                title={color.name}
              >
                {bgColor === color.hex && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

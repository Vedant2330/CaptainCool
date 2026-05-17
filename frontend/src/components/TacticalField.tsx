import React from 'react';

interface TacticalFieldProps {
  fieldPlacement: string;
  targetedLine: string;
  targetedLength: string;
}

export const TacticalField: React.FC<TacticalFieldProps> = ({ fieldPlacement, targetedLine, targetedLength }) => {
  const placementText = (fieldPlacement || "").toLowerCase();
  const lineText = (targetedLine || "").toLowerCase();
  const lengthText = (targetedLength || "").toLowerCase();

  // Field coordinates (x,y) where 0,0 is top left, 100,100 is bottom right. Pitch is center (50, 50).
  const positions: Record<string, { x: number, y: number }> = {
    "third man": { x: 35, y: 15 },
    "fine leg": { x: 65, y: 15 },
    "point": { x: 15, y: 50 },
    "deep point": { x: 8, y: 50 },
    "cover": { x: 25, y: 70 },
    "cover sweeper": { x: 10, y: 75 },
    "mid off": { x: 40, y: 85 },
    "long off": { x: 30, y: 95 },
    "mid on": { x: 60, y: 85 },
    "long on": { x: 70, y: 95 },
    "midwicket": { x: 75, y: 70 },
    "deep midwicket": { x: 90, y: 75 },
    "square leg": { x: 85, y: 50 },
    "deep square leg": { x: 92, y: 50 },
    "fine": { x: 70, y: 25 },
    "slip": { x: 45, y: 35 }
  };

  const activeFielders = Object.entries(positions).filter(([pos]) => placementText.includes(pos));

  // Default to a generic field if nothing matched
  if (activeFielders.length === 0) {
    activeFielders.push(["point", positions["point"]]);
    activeFielders.push(["square leg", positions["square leg"]]);
    activeFielders.push(["mid off", positions["mid off"]]);
    activeFielders.push(["mid on", positions["mid on"]]);
  }

  // Determine impact zone (Pitch is roughly x:48-52, y:40-60)
  // Batter is at y:60, Bowler is at y:40
  let impactY = 52; // Good length
  if (lengthText.includes("yorker") || lengthText.includes("blockhole")) impactY = 58;
  else if (lengthText.includes("short") || lengthText.includes("bouncer")) impactY = 45;
  else if (lengthText.includes("hard")) impactY = 48;

  let impactX = 50; // middle
  if (lineText.includes("outside off") || lineText.includes("wide") || lineText.includes("5th stump")) impactX = 47;
  else if (lineText.includes("leg")) impactX = 53;

  return (
    <div className="w-full aspect-[4/5] max-w-sm mx-auto relative bg-[#0A0D17] border border-cyan-900/40 rounded-xl overflow-hidden shadow-[inset_0_0_50px_rgba(6,182,212,0.05)]">
      
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {/* Subtle radial background gradient for field */}
        <defs>
          <radialGradient id="fieldGradient" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
            <stop offset="0%" stopColor="#16253d" />
            <stop offset="100%" stopColor="#0B0F19" />
          </radialGradient>
          <linearGradient id="pitchGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2a3f54" />
            <stop offset="100%" stopColor="#1a2636" />
          </linearGradient>
          {/* Trajectory gradient */}
          <linearGradient id="trajGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="1" />
          </linearGradient>
        </defs>
        
        {/* Grass / Ground */}
        <circle cx="50" cy="50" r="48" fill="url(#fieldGradient)" stroke="#1e293b" strokeWidth="0.5" />
        
        {/* Inner Circle (30-yard roughly) */}
        <ellipse cx="50" cy="50" rx="30" ry="35" fill="none" stroke="#334155" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.5" />
        
        {/* The Pitch */}
        <rect x="46" y="38" width="8" height="24" fill="url(#pitchGradient)" rx="0.5" stroke="#475569" strokeWidth="0.2" />
        {/* Creases */}
        <line x1="46" y1="41" x2="54" y2="41" stroke="#cbd5e1" strokeWidth="0.3" opacity="0.6" />
        <line x1="46" y1="59" x2="54" y2="59" stroke="#cbd5e1" strokeWidth="0.3" opacity="0.6" />

        {/* Danger Zones (optional context based on line) */}
        {lineText.includes("outside off") && (
          <path d="M 50 60 Q 20 70 10 50 Q 20 40 50 60" fill="#ef4444" opacity="0.05" />
        )}
        {lineText.includes("leg") && (
          <path d="M 50 60 Q 80 70 90 50 Q 80 40 50 60" fill="#ef4444" opacity="0.05" />
        )}

        {/* Bowling Trajectory (Bowler to Impact to Keeper) */}
        <path 
          d={`M 50 38 Q ${50 + (impactX-50)/2} ${38 + (impactY-38)/2} ${impactX} ${impactY}`} 
          fill="none" 
          stroke="url(#trajGradient)" 
          strokeWidth="0.8" 
          className="animate-pulse"
        />
        <path 
          d={`M ${impactX} ${impactY} L ${impactX + (impactX - 50) * 0.5} 62`} 
          fill="none" 
          stroke="#06b6d4" 
          strokeWidth="0.5" 
          opacity="0.4"
          strokeDasharray="1,1"
        />

        {/* Impact Zone Marker */}
        <circle cx={impactX} cy={impactY} r="1.5" fill="#06b6d4" className="animate-ping" opacity="0.3" />
        <circle cx={impactX} cy={impactY} r="0.8" fill="#22d3ee" />

        {/* Wickets */}
        <line x1="49.5" y1="39" x2="50.5" y2="39" stroke="#fcd34d" strokeWidth="0.5" />
        <line x1="49.5" y1="61" x2="50.5" y2="61" stroke="#fcd34d" strokeWidth="0.5" />

        {/* Tactical Fielders */}
        {activeFielders.map(([name, pos], i) => (
          <g key={name} transform={`translate(${pos.x}, ${pos.y})`}>
            {/* Radar ping effect */}
            <circle cx="0" cy="0" r="3" fill="#818cf8" opacity="0.2" className="animate-pulse" />
            <circle cx="0" cy="0" r="1.2" fill="#818cf8" />
            <text x="0" y="4" fontSize="2.5" fill="#94a3b8" textAnchor="middle" className="uppercase font-mono" opacity="0.8">
              {name.replace('deep ', 'D.')}
            </text>
          </g>
        ))}

        {/* Wicketkeeper (always there) */}
        <circle cx="50" cy="65" r="1.2" fill="#cbd5e1" opacity="0.6" />
      </svg>
      
      {/* Legend Overlay */}
      <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5">
          <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_5px_#22d3ee]"></div>
          <span className="text-[8px] text-cyan-200 font-mono tracking-widest uppercase">Target Vector</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-1.5 w-1.5 rounded-full bg-indigo-400"></div>
          <span className="text-[8px] text-indigo-200 font-mono tracking-widest uppercase">Fielder Guard</span>
        </div>
      </div>
    </div>
  );
};

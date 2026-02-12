/**
 * Custom game-specific SVG icons not available in Lucide.
 * These are placeholder SVGs that match the reference aesthetic.
 * Replace with production SVGs when available.
 */
import type { SVGProps } from 'react';

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

export function DemonEnemyIcon({ size = 24, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Horns */}
      <path
        d="M12 8L18 24H14L8 12L12 8Z"
        fill="#DC2626"
        opacity={0.9}
      />
      <path
        d="M52 8L46 24H50L56 12L52 8Z"
        fill="#DC2626"
        opacity={0.9}
      />
      {/* Head */}
      <circle cx="32" cy="34" r="18" fill="#EF4444" />
      {/* Eyes */}
      <ellipse cx="24" cy="30" rx="4" ry="5" fill="#1F2937" />
      <ellipse cx="40" cy="30" rx="4" ry="5" fill="#1F2937" />
      <circle cx="25" cy="29" r="1.5" fill="#FBBF24" />
      <circle cx="41" cy="29" r="1.5" fill="#FBBF24" />
      {/* Mouth */}
      <path
        d="M22 42C22 42 27 48 32 48C37 48 42 42 42 42"
        stroke="#1F2937"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Fangs */}
      <path d="M25 42L27 46L29 42" fill="#F9FAFB" />
      <path d="M35 42L37 46L39 42" fill="#F9FAFB" />
    </svg>
  );
}

export function BossSkullIcon({ size = 24, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Horns */}
      <path
        d="M8 6C8 6 10 18 16 24L14 26C14 26 4 16 8 6Z"
        fill="#7C3AED"
      />
      <path
        d="M56 6C56 6 54 18 48 24L50 26C50 26 60 16 56 6Z"
        fill="#7C3AED"
      />
      {/* Skull */}
      <ellipse cx="32" cy="32" rx="18" ry="20" fill="#8B5CF6" />
      {/* Eye sockets */}
      <ellipse cx="24" cy="28" rx="5" ry="6" fill="#1F2937" />
      <ellipse cx="40" cy="28" rx="5" ry="6" fill="#1F2937" />
      {/* Eye glow */}
      <circle cx="24" cy="28" r="2" fill="#A78BFA" opacity={0.8} />
      <circle cx="40" cy="28" r="2" fill="#A78BFA" opacity={0.8} />
      {/* Nose */}
      <path d="M30 36L32 40L34 36" fill="#1F2937" />
      {/* Teeth */}
      <rect x="22" y="44" width="4" height="6" rx="1" fill="#F9FAFB" />
      <rect x="28" y="44" width="4" height="6" rx="1" fill="#F9FAFB" />
      <rect x="34" y="44" width="4" height="6" rx="1" fill="#F9FAFB" />
      <rect x="40" y="44" width="4" height="6" rx="1" fill="#F9FAFB" />
    </svg>
  );
}

export function TreasureChestIcon({ size = 24, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Glow */}
      <ellipse cx="32" cy="20" rx="14" ry="8" fill="#FBBF24" opacity={0.3} />
      {/* Lid open */}
      <path
        d="M10 28L14 14H50L54 28H10Z"
        fill="#B45309"
        stroke="#92400E"
        strokeWidth="1.5"
      />
      {/* Lid highlight */}
      <path d="M16 16H48L50 24H14L16 16Z" fill="#D97706" />
      {/* Body */}
      <rect x="8" y="28" width="48" height="24" rx="3" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
      {/* Body detail */}
      <rect x="12" y="32" width="40" height="16" rx="2" fill="#B45309" />
      {/* Lock */}
      <rect x="28" y="28" width="8" height="10" rx="2" fill="#FBBF24" />
      <circle cx="32" cy="34" r="2" fill="#92400E" />
      {/* Gold coins peaking */}
      <circle cx="22" cy="22" r="4" fill="#FCD34D" />
      <circle cx="32" cy="18" r="4" fill="#FBBF24" />
      <circle cx="42" cy="22" r="4" fill="#FCD34D" />
    </svg>
  );
}

export function BearTrapIcon({ size = 24, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Base plate */}
      <ellipse cx="32" cy="48" rx="22" ry="6" fill="#4B5563" />
      {/* Jaws - left */}
      <path
        d="M10 36L16 20L20 24L14 36L10 36Z"
        fill="#6B7280"
        stroke="#4B5563"
        strokeWidth="1.5"
      />
      <path
        d="M16 20L20 12L24 18L20 24L16 20Z"
        fill="#9CA3AF"
      />
      {/* Jaws - right */}
      <path
        d="M54 36L48 20L44 24L50 36L54 36Z"
        fill="#6B7280"
        stroke="#4B5563"
        strokeWidth="1.5"
      />
      <path
        d="M48 20L44 12L40 18L44 24L48 20Z"
        fill="#9CA3AF"
      />
      {/* Teeth left */}
      <path d="M14 36L18 28L22 36" fill="#9CA3AF" />
      <path d="M20 36L24 28L28 36" fill="#9CA3AF" />
      {/* Teeth right */}
      <path d="M36 36L40 28L44 36" fill="#9CA3AF" />
      <path d="M42 36L46 28L50 36" fill="#9CA3AF" />
      {/* Center mechanism */}
      <circle cx="32" cy="38" r="6" fill="#6B7280" stroke="#4B5563" strokeWidth="1.5" />
      <circle cx="32" cy="38" r="3" fill="#4B5563" />
      {/* Spring */}
      <path
        d="M26 48L28 42L30 48L32 42L34 48L36 42L38 48"
        stroke="#9CA3AF"
        strokeWidth="1.5"
        fill="none"
      />
    </svg>
  );
}

export function SafePersonIcon({ size = 24, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Speech bubble */}
      <path
        d="M30 8H54C56.2 8 58 9.8 58 12V28C58 30.2 56.2 32 54 32H40L34 38V32H30C27.8 32 26 30.2 26 28V12C26 9.8 27.8 8 30 8Z"
        fill="#06B6D4"
        opacity={0.8}
      />
      {/* Dots in speech bubble */}
      <circle cx="36" cy="20" r="2" fill="#F9FAFB" />
      <circle cx="42" cy="20" r="2" fill="#F9FAFB" />
      <circle cx="48" cy="20" r="2" fill="#F9FAFB" />
      {/* Person head */}
      <circle cx="20" cy="32" r="8" fill="#22D3EE" />
      {/* Person eyes */}
      <circle cx="17" cy="31" r="1.5" fill="#1F2937" />
      <circle cx="23" cy="31" r="1.5" fill="#1F2937" />
      {/* Smile */}
      <path
        d="M16 35C16 35 18 38 20 38C22 38 24 35 24 35"
        stroke="#1F2937"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Person body */}
      <path
        d="M12 56V44C12 42 14 40 16 40H24C26 40 28 42 28 44V56"
        fill="#0891B2"
      />
    </svg>
  );
}

export function ForgeFlowLogo({ size = 32, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Hexagonal shape */}
      <path
        d="M24 2L44 14V34L24 46L4 34V14L24 2Z"
        fill="#1E3A5F"
        stroke="#3B82F6"
        strokeWidth="2"
      />
      {/* Inner glow */}
      <path
        d="M24 6L40 16V32L24 42L8 32V16L24 6Z"
        fill="#1E40AF"
        opacity={0.5}
      />
      {/* G letter */}
      <path
        d="M30 18H22C19.8 18 18 19.8 18 22V26C18 28.2 19.8 30 22 30H28V26H24V24H30V18Z"
        fill="#60A5FA"
      />
      <path
        d="M28 26H30V30H22C19.8 30 18 28.2 18 26"
        stroke="#93C5FD"
        strokeWidth="1"
        fill="none"
      />
    </svg>
  );
}

export function SpawnIcon({ size = 24, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Spawn platform */}
      <ellipse cx="32" cy="48" rx="20" ry="8" fill="#3B82F6" opacity={0.4} />
      {/* Arrow up */}
      <path
        d="M32 10L44 26H36V44H28V26H20L32 10Z"
        fill="#3B82F6"
      />
      {/* Glow rings */}
      <ellipse cx="32" cy="48" rx="16" ry="6" stroke="#3B82F6" strokeWidth="1.5" fill="none" opacity={0.6} />
      <ellipse cx="32" cy="44" rx="12" ry="4" stroke="#60A5FA" strokeWidth="1" fill="none" opacity={0.4} />
    </svg>
  );
}

export function PuzzleIcon({ size = 24, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Puzzle piece */}
      <path
        d="M16 12H28V18C28 18 24 18 24 22C24 26 28 26 28 26V32H34C34 32 34 28 38 28C42 28 42 32 42 32H48V44H42C42 44 42 40 38 40C34 40 34 44 34 44H28V50H16V12Z"
        fill="#22C55E"
        stroke="#16A34A"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function ObjectiveIcon({ size = 24, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Flag pole */}
      <rect x="16" y="8" width="3" height="48" rx="1.5" fill="#6B7280" />
      {/* Flag */}
      <path
        d="M19 8H48L42 20L48 32H19V8Z"
        fill="#3B82F6"
      />
      {/* Star on flag */}
      <path
        d="M33 14L35 19L40 19L36 22L37.5 27L33 24L28.5 27L30 22L26 19L31 19L33 14Z"
        fill="#FBBF24"
      />
      {/* Base */}
      <ellipse cx="17.5" cy="56" rx="8" ry="3" fill="#4B5563" />
    </svg>
  );
}

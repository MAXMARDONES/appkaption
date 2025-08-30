import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const colorSchemes = {
  kaption: {
    name: 'Kaption Green',
    primary: '#00d97e',
    secondary: '#00b86b',
    accent: '#00ff88',
    dark: '#00a85a',
    rgb: '0, 217, 126'
  },
  emerald: {
    name: 'Emerald',
    primary: '#10b981',
    secondary: '#059669',
    accent: '#34d399',
    dark: '#047857',
    rgb: '16, 185, 129'
  },
  forest: {
    name: 'Forest',
    primary: '#16a34a',
    secondary: '#15803d',
    accent: '#4ade80',
    dark: '#14532d',
    rgb: '22, 163, 74'
  },
  mint: {
    name: 'Mint',
    primary: '#06b6d4',
    secondary: '#0891b2',
    accent: '#22d3ee',
    dark: '#0e7490',
    rgb: '6, 182, 212'
  },
  sage: {
    name: 'Sage',
    primary: '#84cc16',
    secondary: '#65a30d',
    accent: '#a3e635',
    dark: '#365314',
    rgb: '132, 204, 22'
  }
}

export const gradientTemplates = [
  { name: 'Mystic Purple', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { name: 'Pink Sunset', gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  { name: 'Ocean Blue', gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { name: 'Emerald Dream', gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
  { name: 'Sunset Glow', gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  { name: 'Soft Pastels', gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
  { name: 'Cherry Blossom', gradient: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' },
  { name: 'Lavender Fields', gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)' }
]

export const fontFamilies = [
  { name: 'Inter', value: 'Inter', class: 'font-inter' },
  { name: 'Poppins', value: 'Poppins', class: 'font-poppins' },
  { name: 'Montserrat', value: 'Montserrat', class: 'font-montserrat' },
  { name: 'Roboto', value: 'Roboto', class: 'font-roboto' }
]

export const visualizationStyles = {
  subtitle: {
    name: 'Subtitle Style',
    description: 'Classic subtitle appearance with bottom positioning'
  },
  overlay: {
    name: 'Overlay Style', 
    description: 'Floating text bubbles with glassmorphism'
  },
  minimal: {
    name: 'Minimal Style',
    description: 'Clean, minimal design with focus on content'
  }
}
